/**
 * NIMMS / OpenLoop IAM
 * Canonical IAM service boundary.
 *
 * IAMService composes identity, authority, delegation, and revocation
 * providers into one application-facing verification boundary.
 *
 * It answers narrowly scoped questions:
 *
 *   - can this identity be resolved?
 *   - is an explicit authority claim present?
 *   - is delegation required and valid when supplied?
 *   - is the relevant identity, authority, or delegation revoked?
 *   - what attributable evidence supports the result?
 *
 * It does NOT:
 *
 *   - authenticate a provider by itself;
 *   - grant authority merely because identity is verified;
 *   - infer authority from identity;
 *   - infer delegation when none is declared;
 *   - evaluate consequence;
 *   - evaluate OpenRisk;
 *   - authorize SAI execution by itself;
 *   - mutate identity, authority, delegation, or revocation records;
 *   - persist IAM records;
 *   - hide unknown or conflicting IAM state.
 *
 * Core invariants:
 *
 *   identity verified     != authority granted
 *   authority granted     != delegation valid
 *   delegation valid      != risk allowed
 *   risk allowed          != SAI result true
 *   role asserted         != role verified
 *   scope matched         != consequence acceptable
 *   not revoked           != currently valid
 *   provider success      != semantic truth
 *   service allowed       != execution performed
 */


/**
 * IAM-service discriminator.
 */
export const IAM_SERVICE_RESULT_TYPE =
  "openloop-iam-service-result" as const;


/**
 * IAM service decision.
 *
 * `allowed`
 *     Explicit IAM structure satisfies the requested authority check.
 *
 * `denied`
 *     Explicit IAM structure does not satisfy the request.
 *
 * `deferred`
 *     The service cannot safely determine the result from available
 *     structure.
 */
export const IAM_SERVICE_DECISIONS =
  Object.freeze([
    "allowed",
    "denied",
    "deferred",
  ] as const);


export type IAMServiceDecision =
  typeof IAM_SERVICE_DECISIONS[number];


/**
 * Identity provider result.
 *
 * TIdentity remains provider-owned until identity.ts establishes the
 * canonical IAM identity record.
 */
export type IAMIdentityResolution<
  TIdentity,
> =
  | {
      readonly status:
        "resolved";

      readonly identity:
        TIdentity;

      readonly identityId:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "not-found"
        | "ambiguous"
        | "unavailable";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Authority provider result.
 *
 * TAuthority remains provider-owned until authority.ts establishes its
 * canonical IAM record.
 */
export type IAMAuthorityResolution<
  TAuthority,
> =
  | {
      readonly status:
        "granted";

      readonly authority:
        TAuthority;

      readonly authorityId:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "denied"
        | "unknown";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Delegation validation result.
 *
 * TDelegation remains provider-owned until delegation.ts establishes its
 * canonical IAM record.
 */
export type IAMDelegationResolution<
  TDelegation,
> =
  | {
      readonly status:
        "valid";

      readonly delegation:
        TDelegation;

      readonly delegationId:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "invalid"
        | "unknown";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Revocation provider result.
 *
 * Revocation is queried separately so absence of a revocation record is
 * never silently converted into proof of positive validity.
 */
export type IAMRevocationResolution =
  | {
      readonly status:
        "clear";

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "revoked";

      readonly revocationId:
        string;

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    }
  | {
      readonly status:
        "unknown";

      readonly reason:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    };


/**
 * Request to resolve one identity.
 */
export interface IAMIdentityResolveRequest {
  readonly subjectId:
    string;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Request to evaluate authority.
 */
export interface IAMAuthorityResolveRequest<
  TIdentity,
> {
  readonly identity:
    TIdentity;

  readonly identityId:
    string;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Request to validate delegation.
 */
export interface IAMDelegationResolveRequest<
  TIdentity,
  TAuthority,
> {
  readonly identity:
    TIdentity;

  readonly identityId:
    string;

  readonly authority:
    TAuthority;

  readonly authorityId:
    string;

  readonly delegationId:
    string;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Request to inspect revocation state.
 */
export interface IAMRevocationResolveRequest {
  readonly identityId:
    string;

  readonly authorityId:
    string;

  readonly delegationId?:
    string;

  readonly at:
    string;

  readonly contextId?:
    string;

  readonly operationId?:
    string;
}


/**
 * Identity provider boundary.
 */
export interface IAMIdentityProvider<
  TIdentity,
> {
  resolveIdentity(
    request:
      IAMIdentityResolveRequest,
  ):
    | IAMIdentityResolution<
        TIdentity
      >
    | Promise<
        IAMIdentityResolution<
          TIdentity
        >
      >;
}


/**
 * Authority provider boundary.
 */
export interface IAMAuthorityProvider<
  TIdentity,
  TAuthority,
> {
  resolveAuthority(
    request:
      IAMAuthorityResolveRequest<
        TIdentity
      >,
  ):
    | IAMAuthorityResolution<
        TAuthority
      >
    | Promise<
        IAMAuthorityResolution<
          TAuthority
        >
      >;
}


/**
 * Delegation provider boundary.
 */
export interface IAMDelegationProvider<
  TIdentity,
  TAuthority,
  TDelegation,
> {
  resolveDelegation(
    request:
      IAMDelegationResolveRequest<
        TIdentity,
        TAuthority
      >,
  ):
    | IAMDelegationResolution<
        TDelegation
      >
    | Promise<
        IAMDelegationResolution<
          TDelegation
        >
      >;
}


/**
 * Revocation provider boundary.
 */
export interface IAMRevocationProvider {
  resolveRevocation(
    request:
      IAMRevocationResolveRequest,
  ):
    | IAMRevocationResolution
    | Promise<
        IAMRevocationResolution
      >;
}


/**
 * IAM service runtime.
 *
 * Time remains injectable for deterministic tests.
 */
export interface IAMServiceRuntime {
  readonly now:
    () => string;
}


/**
 * IAM service construction options.
 */
export interface CreateIAMServiceOptions<
  TIdentity,
  TAuthority,
  TDelegation,
> {
  readonly identity:
    IAMIdentityProvider<
      TIdentity
    >;

  readonly authority:
    IAMAuthorityProvider<
      TIdentity,
      TAuthority
    >;

  readonly delegation:
    IAMDelegationProvider<
      TIdentity,
      TAuthority,
      TDelegation
    >;

  readonly revocation:
    IAMRevocationProvider;

  readonly runtime?:
    Partial<
      IAMServiceRuntime
    >;
}


/**
 * Application-facing IAM verification request.
 *
 * Delegation is explicit. If delegationId is absent, the service does
 * not invent or search for delegated authority.
 */
export interface IAMServiceVerifyRequest {
  readonly id:
    string;

  readonly subjectId:
    string;

  readonly action:
    string;

  readonly resource?:
    string;

  readonly scope:
    readonly string[];

  readonly delegationId?:
    string;

  readonly contextId?:
    string;

  readonly operationId?:
    string;

  readonly requestedAt:
    string;
}


/**
 * Successful verification payload.
 */
export interface IAMServiceAllowedResult<
  TIdentity,
  TAuthority,
  TDelegation,
> {
  readonly id:
    string;

  readonly type:
    typeof IAM_SERVICE_RESULT_TYPE;

  readonly requestId:
    string;

  readonly decision:
    "allowed";

  readonly identityId:
    string;

  readonly authorityId:
    string;

  readonly delegationId?:
    string;

  readonly identity:
    TIdentity;

  readonly authority:
    TAuthority;

  readonly delegation?:
    TDelegation;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly evaluatedAt:
    string;
}


/**
 * Denied or deferred verification payload.
 */
export interface IAMServiceStoppedResult {
  readonly id:
    string;

  readonly type:
    typeof IAM_SERVICE_RESULT_TYPE;

  readonly requestId:
    string;

  readonly decision:
    "denied"
    | "deferred";

  readonly reason:
    string;

  readonly identityId?:
    string;

  readonly authorityId?:
    string;

  readonly delegationId?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];

  readonly evaluatedAt:
    string;
}


/**
 * Canonical IAM service result.
 */
export type IAMServiceResult<
  TIdentity,
  TAuthority,
  TDelegation,
> =
  | IAMServiceAllowedResult<
      TIdentity,
      TAuthority,
      TDelegation
    >
  | IAMServiceStoppedResult;


/**
 * Composed IAM service.
 */
export interface IAMService<
  TIdentity,
  TAuthority,
  TDelegation,
> {
  verify(
    request:
      IAMServiceVerifyRequest,
  ): Promise<
    IAMServiceResult<
      TIdentity,
      TAuthority,
      TDelegation
    >
  >;
}


/**
 * Create one IAM orchestration service.
 *
 * Composition order:
 *
 *   identity
 *       ↓
 *   authority
 *       ↓
 *   optional explicit delegation
 *       ↓
 *   revocation
 *       ↓
 *   allowed / denied / deferred
 *
 * Denial and deferral are returned structurally.
 *
 * Unexpected provider failure throws IAMServiceError.
 */
export function createIAMService<
  TIdentity = unknown,
  TAuthority = unknown,
  TDelegation = unknown,
>(
  options:
    CreateIAMServiceOptions<
      TIdentity,
      TAuthority,
      TDelegation
    >,
): IAMService<
  TIdentity,
  TAuthority,
  TDelegation
> {
  validateOptions(
    options,
  );

  const runtime =
    createRuntime(
      options.runtime,
    );

  return Object.freeze({
    async verify(
      request:
        IAMServiceVerifyRequest,
    ) {
      validateVerifyRequest(
        request,
      );

      try {
        const identity =
          await options.identity
            .resolveIdentity({
              subjectId:
                request.subjectId,

              ...(request.contextId
                !== undefined
                ? {
                    contextId:
                      request.contextId,
                  }
                : {}),

              ...(request.operationId
                !== undefined
                ? {
                    operationId:
                      request.operationId,
                  }
                : {}),
            });

        validateIdentityResolution(
          identity,
        );

        if (
          identity.status
          !== "resolved"
        ) {
          return stoppedResult({
            request,
            runtime,
            decision:
              identity.status
              === "not-found"
                ? "denied"
                : "deferred",
            reason:
              identity.reason,
            evidenceIds:
              identity.evidenceIds,
            unknowns:
              identity.unknowns,
            conflicts:
              identity.conflicts,
          });
        }

        const authority =
          await options.authority
            .resolveAuthority({
              identity:
                identity.identity,

              identityId:
                identity.identityId,

              action:
                request.action,

              ...(request.resource
                !== undefined
                ? {
                    resource:
                      request.resource,
                  }
                : {}),

              scope:
                request.scope,

              ...(request.contextId
                !== undefined
                ? {
                    contextId:
                      request.contextId,
                  }
                : {}),

              ...(request.operationId
                !== undefined
                ? {
                    operationId:
                      request.operationId,
                  }
                : {}),
            });

        validateAuthorityResolution(
          authority,
        );

        const accumulatedEvidence =
          [
            ...identity.evidenceIds,
            ...authority.evidenceIds,
          ];

        const accumulatedUnknowns =
          [
            ...identity.unknowns,
            ...authority.unknowns,
          ];

        const accumulatedConflicts =
          [
            ...identity.conflicts,
            ...authority.conflicts,
          ];

        if (
          authority.status
          !== "granted"
        ) {
          return stoppedResult({
            request,
            runtime,
            decision:
              authority.status
              === "denied"
                ? "denied"
                : "deferred",
            reason:
              authority.reason,
            identityId:
              identity.identityId,
            evidenceIds:
              accumulatedEvidence,
            unknowns:
              accumulatedUnknowns,
            conflicts:
              accumulatedConflicts,
          });
        }

        let delegation:
          IAMDelegationResolution<
            TDelegation
          > | undefined;

        if (
          request.delegationId
          !== undefined
        ) {
          delegation =
            await options.delegation
              .resolveDelegation({
                identity:
                  identity.identity,

                identityId:
                  identity.identityId,

                authority:
                  authority.authority,

                authorityId:
                  authority.authorityId,

                delegationId:
                  request.delegationId,

                action:
                  request.action,

                ...(request.resource
                  !== undefined
                  ? {
                      resource:
                        request.resource,
                    }
                  : {}),

                scope:
                  request.scope,

                ...(request.contextId
                  !== undefined
                  ? {
                      contextId:
                        request.contextId,
                    }
                  : {}),

                ...(request.operationId
                  !== undefined
                  ? {
                      operationId:
                        request.operationId,
                    }
                  : {}),
              });

          validateDelegationResolution(
            delegation,
          );

          accumulatedEvidence.push(
            ...delegation.evidenceIds,
          );

          accumulatedUnknowns.push(
            ...delegation.unknowns,
          );

          accumulatedConflicts.push(
            ...delegation.conflicts,
          );

          if (
            delegation.status
            !== "valid"
          ) {
            return stoppedResult({
              request,
              runtime,
              decision:
                delegation.status
                === "invalid"
                  ? "denied"
                  : "deferred",
              reason:
                delegation.reason,
              identityId:
                identity.identityId,
              authorityId:
                authority.authorityId,
              delegationId:
                request.delegationId,
              evidenceIds:
                accumulatedEvidence,
              unknowns:
                accumulatedUnknowns,
              conflicts:
                accumulatedConflicts,
            });
          }
        }

        const revocation =
          await options.revocation
            .resolveRevocation({
              identityId:
                identity.identityId,

              authorityId:
                authority.authorityId,

              ...(delegation?.status
                === "valid"
                ? {
                    delegationId:
                      delegation
                        .delegationId,
                  }
                : {}),

              at:
                runtime.now(),

              ...(request.contextId
                !== undefined
                ? {
                    contextId:
                      request.contextId,
                  }
                : {}),

              ...(request.operationId
                !== undefined
                ? {
                    operationId:
                      request.operationId,
                  }
                : {}),
            });

        validateRevocationResolution(
          revocation,
        );

        accumulatedEvidence.push(
          ...revocation.evidenceIds,
        );

        accumulatedUnknowns.push(
          ...revocation.unknowns,
        );

        accumulatedConflicts.push(
          ...revocation.conflicts,
        );

        if (
          revocation.status
          === "revoked"
        ) {
          return stoppedResult({
            request,
            runtime,
            decision:
              "denied",
            reason:
              revocation.reason,
            identityId:
              identity.identityId,
            authorityId:
              authority.authorityId,
            ...(delegation?.status
              === "valid"
              ? {
                  delegationId:
                    delegation
                      .delegationId,
                }
              : {}),
            evidenceIds:
              accumulatedEvidence,
            unknowns:
              accumulatedUnknowns,
            conflicts:
              accumulatedConflicts,
          });
        }

        if (
          revocation.status
          === "unknown"
        ) {
          return stoppedResult({
            request,
            runtime,
            decision:
              "deferred",
            reason:
              revocation.reason,
            identityId:
              identity.identityId,
            authorityId:
              authority.authorityId,
            ...(delegation?.status
              === "valid"
              ? {
                  delegationId:
                    delegation
                      .delegationId,
                }
              : {}),
            evidenceIds:
              accumulatedEvidence,
            unknowns:
              accumulatedUnknowns,
            conflicts:
              accumulatedConflicts,
          });
        }

        const evaluatedAt =
          runtime.now();

        validateTimestamp(
          evaluatedAt,
          "iam.evaluatedAt",
        );

        const result:
          IAMServiceAllowedResult<
            TIdentity,
            TAuthority,
            TDelegation
          > = {
            id:
              `${request.id}:iam`,

            type:
              IAM_SERVICE_RESULT_TYPE,

            requestId:
              request.id,

            decision:
              "allowed",

            identityId:
              identity.identityId,

            authorityId:
              authority.authorityId,

            ...(delegation?.status
              === "valid"
              ? {
                  delegationId:
                    delegation
                      .delegationId,
                }
              : {}),

            identity:
              identity.identity,

            authority:
              authority.authority,

            ...(delegation?.status
              === "valid"
              ? {
                  delegation:
                    delegation
                      .delegation,
                }
              : {}),

            evidenceIds:
              uniqueStrings(
                accumulatedEvidence,
              ),

            unknowns:
              uniqueStrings(
                accumulatedUnknowns,
              ),

            conflicts:
              uniqueStrings(
                accumulatedConflicts,
              ),

            evaluatedAt,
          };

        return deepFreeze(
          result,
        );
      } catch (
        error:
          unknown
      ) {
        if (
          error instanceof
          IAMServiceError
        ) {
          throw error;
        }

        throw new IAMServiceError({
          code:
            "IAM_PROVIDER_FAILED",

          message:
            "An IAM provider failed unexpectedly.",

          requestId:
            request.id,

          cause:
            error,
        });
      }
    },
  });
}


/**
 * Return whether a service result allows IAM admission.
 *
 * This does not mean OpenRisk or SAI execution is allowed.
 */
export function isIAMAllowed(
  result:
    IAMServiceResult<
      unknown,
      unknown,
      unknown
    >,
): result is IAMServiceAllowedResult<
  unknown,
  unknown,
  unknown
> {
  return result.decision
    === "allowed";
}


/**
 * Return whether IAM explicitly denied the requested authority.
 */
export function isIAMDenied(
  result:
    IAMServiceResult<
      unknown,
      unknown,
      unknown
    >,
): boolean {
  return result.decision
    === "denied";
}


/**
 * Return whether IAM requires more information or provider availability
 * before a decision can safely be made.
 */
export function isIAMDeferred(
  result:
    IAMServiceResult<
      unknown,
      unknown,
      unknown
    >,
): boolean {
  return result.decision
    === "deferred";
}


/**
 * Runtime decision guard.
 */
export function isIAMServiceDecision(
  value:
    unknown,
): value is IAMServiceDecision {
  return includesString(
    IAM_SERVICE_DECISIONS,
    value,
  );
}


/**
 * Validate service construction.
 */
function validateOptions(
  value:
    CreateIAMServiceOptions<
      unknown,
      unknown,
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_SERVICE_OPTIONS",
      "IAM service options must be an ordinary object.",
    );
  }

  if (
    !isOrdinaryRecord(
      value.identity,
    )
    || typeof value.identity
      .resolveIdentity
    !== "function"
  ) {
    throw iamError(
      "INVALID_IAM_IDENTITY_PROVIDER",
      "IAM service requires an identity provider.",
    );
  }

  if (
    !isOrdinaryRecord(
      value.authority,
    )
    || typeof value.authority
      .resolveAuthority
    !== "function"
  ) {
    throw iamError(
      "INVALID_IAM_AUTHORITY_PROVIDER",
      "IAM service requires an authority provider.",
    );
  }

  if (
    !isOrdinaryRecord(
      value.delegation,
    )
    || typeof value.delegation
      .resolveDelegation
    !== "function"
  ) {
    throw iamError(
      "INVALID_IAM_DELEGATION_PROVIDER",
      "IAM service requires a delegation provider.",
    );
  }

  if (
    !isOrdinaryRecord(
      value.revocation,
    )
    || typeof value.revocation
      .resolveRevocation
    !== "function"
  ) {
    throw iamError(
      "INVALID_IAM_REVOCATION_PROVIDER",
      "IAM service requires a revocation provider.",
    );
  }
}


/**
 * Validate application-facing verification request.
 */
function validateVerifyRequest(
  value:
    IAMServiceVerifyRequest,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_VERIFY_REQUEST",
      "IAM verification request must be an ordinary object.",
    );
  }

  validateRequiredString(
    value.id,
    "iam.request.id",
  );

  validateRequiredString(
    value.subjectId,
    "iam.request.subjectId",
  );

  validateRequiredString(
    value.action,
    "iam.request.action",
  );

  if (
    value.resource !== undefined
  ) {
    validateRequiredString(
      value.resource,
      "iam.request.resource",
    );
  }

  validateStringCollection(
    value.scope,
    "iam.request.scope",
  );

  if (
    value.delegationId
    !== undefined
  ) {
    validateRequiredString(
      value.delegationId,
      "iam.request.delegationId",
    );
  }

  if (
    value.contextId !== undefined
  ) {
    validateRequiredString(
      value.contextId,
      "iam.request.contextId",
    );
  }

  if (
    value.operationId
    !== undefined
  ) {
    validateRequiredString(
      value.operationId,
      "iam.request.operationId",
    );
  }

  validateTimestamp(
    value.requestedAt,
    "iam.request.requestedAt",
  );
}


/**
 * Validate identity provider output.
 */
function validateIdentityResolution(
  value:
    IAMIdentityResolution<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_IDENTITY_RESULT",
      "Identity provider returned an invalid result.",
    );
  }

  validateResultCollections(
    value,
  );

  if (
    value.status === "resolved"
  ) {
    validateRequiredString(
      value.identityId,
      "iam.identity.identityId",
    );
  } else {
    validateRequiredString(
      value.reason,
      "iam.identity.reason",
    );
  }
}


/**
 * Validate authority provider output.
 */
function validateAuthorityResolution(
  value:
    IAMAuthorityResolution<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_AUTHORITY_RESULT",
      "Authority provider returned an invalid result.",
    );
  }

  validateResultCollections(
    value,
  );

  if (
    value.status === "granted"
  ) {
    validateRequiredString(
      value.authorityId,
      "iam.authority.authorityId",
    );
  } else {
    validateRequiredString(
      value.reason,
      "iam.authority.reason",
    );
  }
}


/**
 * Validate delegation provider output.
 */
function validateDelegationResolution(
  value:
    IAMDelegationResolution<
      unknown
    >,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_DELEGATION_RESULT",
      "Delegation provider returned an invalid result.",
    );
  }

  validateResultCollections(
    value,
  );

  if (
    value.status === "valid"
  ) {
    validateRequiredString(
      value.delegationId,
      "iam.delegation.delegationId",
    );
  } else {
    validateRequiredString(
      value.reason,
      "iam.delegation.reason",
    );
  }
}


/**
 * Validate revocation provider output.
 */
function validateRevocationResolution(
  value:
    IAMRevocationResolution,
): void {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw iamError(
      "INVALID_IAM_REVOCATION_RESULT",
      "Revocation provider returned an invalid result.",
    );
  }

  validateResultCollections(
    value,
  );

  if (
    value.status === "revoked"
  ) {
    validateRequiredString(
      value.revocationId,
      "iam.revocation.revocationId",
    );

    validateRequiredString(
      value.reason,
      "iam.revocation.reason",
    );
  } else if (
    value.status === "unknown"
  ) {
    validateRequiredString(
      value.reason,
      "iam.revocation.reason",
    );
  }
}


/**
 * Validate shared provider result collections.
 */
function validateResultCollections(
  value:
    {
      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): void {
  validateStringCollection(
    value.evidenceIds,
    "iam.result.evidenceIds",
  );

  validateStringCollection(
    value.unknowns,
    "iam.result.unknowns",
  );

  validateStringCollection(
    value.conflicts,
    "iam.result.conflicts",
  );
}


/**
 * Create stopped service result.
 */
function stoppedResult(
  input:
    {
      readonly request:
        IAMServiceVerifyRequest;

      readonly runtime:
        IAMServiceRuntime;

      readonly decision:
        "denied"
        | "deferred";

      readonly reason:
        string;

      readonly identityId?:
        string;

      readonly authorityId?:
        string;

      readonly delegationId?:
        string;

      readonly evidenceIds:
        readonly string[];

      readonly unknowns:
        readonly string[];

      readonly conflicts:
        readonly string[];
    },
): IAMServiceStoppedResult {
  const evaluatedAt =
    input.runtime.now();

  validateTimestamp(
    evaluatedAt,
    "iam.evaluatedAt",
  );

  return deepFreeze({
    id:
      `${input.request.id}:iam`,

    type:
      IAM_SERVICE_RESULT_TYPE,

    requestId:
      input.request.id,

    decision:
      input.decision,

    reason:
      input.reason,

    ...(input.identityId
      !== undefined
      ? {
          identityId:
            input.identityId,
        }
      : {}),

    ...(input.authorityId
      !== undefined
      ? {
          authorityId:
            input.authorityId,
        }
      : {}),

    ...(input.delegationId
      !== undefined
      ? {
          delegationId:
            input.delegationId,
        }
      : {}),

    evidenceIds:
      uniqueStrings(
        input.evidenceIds,
      ),

    unknowns:
      uniqueStrings(
        input.unknowns,
      ),

    conflicts:
      uniqueStrings(
        input.conflicts,
      ),

    evaluatedAt,
  });
}


/**
 * Create deterministic runtime boundary.
 */
function createRuntime(
  input:
    Partial<
      IAMServiceRuntime
    >
    | undefined,
): IAMServiceRuntime {
  const runtime:
    IAMServiceRuntime = {
      now:
        input?.now
        ?? (() =>
          new Date()
            .toISOString()),
    };

  validateTimestamp(
    runtime.now(),
    "iam.runtime.now",
  );

  return Object.freeze(
    runtime,
  );
}


/**
 * IAM service structural failure vocabulary.
 *
 * Denial and deferral are not failures.
 */
export type IAMServiceErrorCode =
  | "INVALID_IAM_SERVICE_OPTIONS"
  | "INVALID_IAM_IDENTITY_PROVIDER"
  | "INVALID_IAM_AUTHORITY_PROVIDER"
  | "INVALID_IAM_DELEGATION_PROVIDER"
  | "INVALID_IAM_REVOCATION_PROVIDER"
  | "INVALID_IAM_VERIFY_REQUEST"
  | "INVALID_IAM_IDENTITY_RESULT"
  | "INVALID_IAM_AUTHORITY_RESULT"
  | "INVALID_IAM_DELEGATION_RESULT"
  | "INVALID_IAM_REVOCATION_RESULT"
  | "IAM_PROVIDER_FAILED"
  | "INVALID_IAM_TIMESTAMP"
  | "INVALID_IAM_VALUE"
  | "DUPLICATE_IAM_VALUE";


export interface IAMServiceErrorOptions {
  readonly code:
    IAMServiceErrorCode;

  readonly message:
    string;

  readonly requestId?:
    string;

  readonly cause?:
    unknown;
}


/**
 * Unexpected IAM service failure.
 */
export class IAMServiceError
  extends Error {

  readonly code:
    IAMServiceErrorCode;

  readonly requestId?:
    string;

  override readonly cause?:
    unknown;

  constructor(
    options:
      IAMServiceErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "IAMServiceError";

    this.code =
      options.code;

    if (
      options.requestId
      !== undefined
    ) {
      this.requestId =
        options.requestId;
    }

    if (
      options.cause !== undefined
    ) {
      this.cause =
        options.cause;
    }
  }
}


/**
 * Construct bounded IAM error.
 */
function iamError(
  code:
    IAMServiceErrorCode,

  message:
    string,
): IAMServiceError {
  return new IAMServiceError({
    code,
    message,
  });
}


/**
 * Validate string collection.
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
    throw iamError(
      "INVALID_IAM_VALUE",
      `${path} must be an array.`,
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

  if (
    new Set(
      value,
    ).size !== value.length
  ) {
    throw iamError(
      "DUPLICATE_IAM_VALUE",
      `${path} must contain unique values.`,
    );
  }
}


/**
 * Validate required string.
 */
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
    throw iamError(
      "INVALID_IAM_VALUE",
      `${path} cannot be empty.`,
    );
  }
}


/**
 * Validate timestamp.
 */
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
    throw iamError(
      "INVALID_IAM_TIMESTAMP",
      `${path} is not a valid timestamp.`,
    );
  }
}


/**
 * Immutable de-duplicated string collection.
 */
function uniqueStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...new Set(
      values,
    ),
  ]);
}


/**
 * Generic tuple-membership guard.
 */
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
      vocabulary as
        readonly string[]
    ).includes(
      value,
    )
  );
}


/**
 * Ordinary-object guard.
 */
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


/**
 * Freeze ordinary IAM-owned result structure.
 *
 * Provider-owned identity, authority, and delegation values may be
 * ordinary objects. The service freezes them only inside the returned
 * result; it never mutates their fields.
 */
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
