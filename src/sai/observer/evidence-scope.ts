/**
 * NIMMS / SAI
 * Evidence scope.
 *
 * EvidenceScope defines the explicit structural boundary within which an
 * observer or operator may consider attributable material.
 *
 * It records:
 *
 *   - which evidence references are explicitly included;
 *   - which evidence references are explicitly excluded;
 *   - which evidence domains are permitted;
 *   - whether the boundary is closed or open;
 *   - optional parent-scope attribution;
 *   - when the scope was created.
 *
 * It does NOT:
 *
 *   - determine whether evidence is true;
 *   - determine whether a source is trustworthy;
 *   - determine whether evidence supports or opposes a claim;
 *   - grant authority to retrieve evidence;
 *   - expand an observer's authority;
 *   - classify consequence;
 *   - prove completeness;
 *   - infer missing evidence;
 *   - erase excluded evidence;
 *   - convert availability into relevance.
 *
 * Core invariants:
 *
 *   included        != true
 *   excluded        != false
 *   available       != relevant
 *   permitted       != required
 *   visible         != authorized
 *   closed          != complete knowledge
 *   open            != unrestricted
 *   evidence scope  != authority scope
 *   reference       != evidence content
 */


/**
 * Evidence-scope discriminator.
 *
 * EvidenceScope is structural context rather than a canonical SaiRecord.
 */
export const EVIDENCE_SCOPE_TYPE =
  "evidence-scope" as const;


/**
 * Evidence domain.
 *
 * A domain is a bounded structural namespace from which evidence may be
 * considered.
 *
 * `id`
 *     Stable domain identifier.
 *
 * `kind`
 *     Optional high-level classification.
 *
 * `label`
 *     Optional human-readable label.
 *
 * `reference`
 *     Optional external/internal reference describing the domain.
 *
 * Domain declaration does not imply access authority.
 */
export interface EvidenceDomain {
  readonly id:
    string;

  readonly kind?:
    string;

  readonly label?:
    string;

  readonly reference?:
    string;
}


/**
 * Evidence reference.
 *
 * This identifies material at the evidence boundary without importing
 * or interpreting its content.
 *
 * `id`
 *     Canonical evidence/reference identifier.
 *
 * `domainId`
 *     Optional domain containing the evidence.
 *
 * `type`
 *     Optional structural/media classification.
 *
 * `reference`
 *     Optional attributable URI, provider identifier, file identifier,
 *     message identifier, record reference, or other source pointer.
 *
 * `observedAt`
 *     Optional source-attributed time.
 *
 * `recordedAt`
 *     Optional time the reference entered structural memory.
 *
 * These fields describe attribution only.
 */
export interface EvidenceReference {
  readonly id:
    string;

  readonly domainId?:
    string;

  readonly type?:
    string;

  readonly reference?:
    string;

  readonly observedAt?:
    string;

  readonly recordedAt?:
    string;
}


/**
 * Canonical immutable evidence scope.
 *
 * Included and excluded references are intentionally separate arrays.
 * A reference may never appear in both.
 */
export interface EvidenceScope {
  readonly id:
    string;

  readonly type:
    typeof EVIDENCE_SCOPE_TYPE;

  readonly included:
    readonly EvidenceReference[];

  readonly excluded:
    readonly EvidenceReference[];

  readonly permittedDomains:
    readonly EvidenceDomain[];

  /**
   * A closed scope prevents undeclared evidence from being consumed by
   * an operation.
   *
   * Closed does not mean the scope contains all evidence that exists.
   */
  readonly closed:
    boolean;

  /**
   * Optional parent scope from which this scope was explicitly derived.
   *
   * Parentage does not automatically inherit evidence or authority.
   */
  readonly parentScopeId?:
    string;

  readonly createdAt:
    string;
}


/**
 * Input accepted by createEvidenceScope().
 *
 * Optional collections receive immutable empty defaults.
 *
 * The factory does not silently infer evidence from domains or a parent
 * scope.
 */
export interface CreateEvidenceScopeInput {
  readonly id:
    string;

  readonly included?:
    readonly EvidenceReference[];

  readonly excluded?:
    readonly EvidenceReference[];

  readonly permittedDomains?:
    readonly EvidenceDomain[];

  readonly closed?:
    boolean;

  readonly parentScopeId?:
    string;

  readonly createdAt:
    string;
}


/**
 * Create one canonical immutable evidence scope.
 *
 * Input is validated before arrays and nested structures are copied and
 * frozen.
 */
export function createEvidenceScope(
  input:
    CreateEvidenceScopeInput,
): EvidenceScope {
  validateEvidenceScopeInput(
    input,
  );

  const scope:
    EvidenceScope = {
      id:
        input.id,

      type:
        EVIDENCE_SCOPE_TYPE,

      included:
        Object.freeze(
          (
            input.included
            ?? []
          ).map(
            createEvidenceReference,
          ),
        ),

      excluded:
        Object.freeze(
          (
            input.excluded
            ?? []
          ).map(
            createEvidenceReference,
          ),
        ),

      permittedDomains:
        Object.freeze(
          (
            input.permittedDomains
            ?? []
          ).map(
            createEvidenceDomain,
          ),
        ),

      closed:
        input.closed
        ?? true,

      ...(input.parentScopeId
        !== undefined
        ? {
            parentScopeId:
              input.parentScopeId,
          }
        : {}),

      createdAt:
        input.createdAt,
    };

  return deepFreeze(
    scope,
  );
}


/**
 * Validate an EvidenceScope crossing a repository, serialization,
 * adapter, or test boundary.
 */
export function assertEvidenceScope(
  value:
    unknown,
): asserts value is EvidenceScope {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE",
      "Evidence scope must be an ordinary object.",
    );
  }

  if (
    value.type
    !== EVIDENCE_SCOPE_TYPE
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_TYPE",
      "Evidence scope has an invalid type discriminator.",
      "evidenceScope.type",
    );
  }

  validateRequiredString(
    value.id,
    "evidenceScope.id",
  );

  validateReferenceCollection(
    value.included,
    "evidenceScope.included",
  );

  validateReferenceCollection(
    value.excluded,
    "evidenceScope.excluded",
  );

  validateDomainCollection(
    value.permittedDomains,
    "evidenceScope.permittedDomains",
  );

  if (
    typeof value.closed
    !== "boolean"
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_CLOSURE",
      "Evidence scope closure must be boolean.",
      "evidenceScope.closed",
    );
  }

  if (
    value.parentScopeId
    !== undefined
  ) {
    validateRequiredString(
      value.parentScopeId,
      "evidenceScope.parentScopeId",
    );
  }

  validateTimestamp(
    value.createdAt,
    "evidenceScope.createdAt",
  );

  validateEvidenceScopeSemantics(
    value as unknown as
      EvidenceScope,
  );
}


/**
 * Non-throwing evidence-scope guard.
 */
export function isEvidenceScope(
  value:
    unknown,
): value is EvidenceScope {
  try {
    assertEvidenceScope(
      value,
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Non-throwing evidence-reference guard.
 */
export function isEvidenceReference(
  value:
    unknown,
): value is EvidenceReference {
  try {
    validateEvidenceReference(
      value,
      "evidenceReference",
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Non-throwing evidence-domain guard.
 */
export function isEvidenceDomain(
  value:
    unknown,
): value is EvidenceDomain {
  try {
    validateEvidenceDomain(
      value,
      "evidenceDomain",
    );

    return true;
  } catch {
    return false;
  }
}


/**
 * Whether an evidence identifier is explicitly included.
 */
export function includesEvidence(
  scope:
    EvidenceScope,

  evidenceId:
    string,
): boolean {
  assertEvidenceScope(
    scope,
  );

  validateRequiredString(
    evidenceId,
    "evidenceId",
  );

  return scope.included.some(
    reference =>
      reference.id
      === evidenceId,
  );
}


/**
 * Whether an evidence identifier is explicitly excluded.
 */
export function excludesEvidence(
  scope:
    EvidenceScope,

  evidenceId:
    string,
): boolean {
  assertEvidenceScope(
    scope,
  );

  validateRequiredString(
    evidenceId,
    "evidenceId",
  );

  return scope.excluded.some(
    reference =>
      reference.id
      === evidenceId,
  );
}


/**
 * Whether a domain is explicitly permitted.
 *
 * An empty permitted-domain collection is treated as "no domain
 * restriction declared" rather than "no domains exist".
 *
 * Evidence admission itself remains governed by included/excluded
 * references and the `closed` boundary.
 */
export function permitsEvidenceDomain(
  scope:
    EvidenceScope,

  domainId:
    string,
): boolean {
  assertEvidenceScope(
    scope,
  );

  validateRequiredString(
    domainId,
    "domainId",
  );

  if (
    scope.permittedDomains.length
    === 0
  ) {
    return true;
  }

  return scope.permittedDomains.some(
    domain =>
      domain.id
      === domainId,
  );
}


/**
 * Determine whether a reference may be considered by this scope.
 *
 * Rules:
 *
 *   1. Explicit exclusion always wins.
 *   2. A declared domain must be permitted.
 *   3. Explicit inclusion is admitted.
 *   4. For a closed scope, undeclared evidence is denied.
 *   5. For an open scope, undeclared non-excluded evidence is admitted
 *      within any declared domain constraints.
 *
 * This is evidence-boundary logic only. It is NOT an authority check.
 */
export function canConsiderEvidence(
  scope:
    EvidenceScope,

  reference:
    EvidenceReference,
): boolean {
  assertEvidenceScope(
    scope,
  );

  validateEvidenceReference(
    reference,
    "evidenceReference",
  );

  if (
    excludesEvidence(
      scope,
      reference.id,
    )
  ) {
    return false;
  }

  if (
    reference.domainId
    !== undefined
    && !permitsEvidenceDomain(
      scope,
      reference.domainId,
    )
  ) {
    return false;
  }

  if (
    includesEvidence(
      scope,
      reference.id,
    )
  ) {
    return true;
  }

  return !scope.closed;
}


/**
 * Narrow an evidence scope without mutating its parent.
 *
 * A child scope may:
 *
 *   - remove included evidence;
 *   - add exclusions;
 *   - narrow permitted domains;
 *   - close an open parent.
 *
 * It may NOT:
 *
 *   - add evidence absent from a closed parent;
 *   - re-include explicitly excluded evidence;
 *   - widen the parent's domain restriction;
 *   - reopen a closed parent.
 *
 * This is boundary narrowing, not authority delegation.
 */
export function createChildEvidenceScope(
  parent:
    EvidenceScope,

  input: {
    readonly id:
      string;

    readonly included?:
      readonly EvidenceReference[];

    readonly excluded?:
      readonly EvidenceReference[];

    readonly permittedDomains?:
      readonly EvidenceDomain[];

    readonly closed?:
      boolean;

    readonly createdAt:
      string;
  },
): EvidenceScope {
  assertEvidenceScope(
    parent,
  );

  validateRequiredString(
    input.id,
    "childEvidenceScope.id",
  );

  if (
    input.id === parent.id
  ) {
    throw evidenceScopeError(
      "SELF_PARENT_EVIDENCE_SCOPE",
      "A child evidence scope must have a distinct identity.",
      "childEvidenceScope.id",
      [
        input.id,
      ],
    );
  }

  const included =
    input.included
    ?? parent.included;

  const excluded =
    input.excluded
    ?? parent.excluded;

  const permittedDomains =
    input.permittedDomains
    ?? parent.permittedDomains;

  const closed =
    input.closed
    ?? parent.closed;

  if (
    parent.closed
    && !closed
  ) {
    throw evidenceScopeError(
      "CLOSED_SCOPE_REOPENED",
      "A child evidence scope cannot reopen a closed parent boundary.",
      "childEvidenceScope.closed",
    );
  }

  const parentIncluded =
    new Set(
      parent.included.map(
        reference =>
          reference.id,
      ),
    );

  const parentExcluded =
    new Set(
      parent.excluded.map(
        reference =>
          reference.id,
      ),
    );

  if (
    parent.closed
  ) {
    const widened =
      included
        .map(
          reference =>
            reference.id,
        )
        .filter(
          identifier =>
            !parentIncluded.has(
              identifier,
            ),
        );

    if (
      widened.length > 0
    ) {
      throw evidenceScopeError(
        "CHILD_SCOPE_WIDENS_CLOSED_PARENT",
        "A child evidence scope cannot add evidence outside a closed parent scope.",
        "childEvidenceScope.included",
        widened,
      );
    }
  }

  const reintroduced =
    included
      .map(
        reference =>
          reference.id,
      )
      .filter(
        identifier =>
          parentExcluded.has(
            identifier,
          ),
      );

  if (
    reintroduced.length > 0
  ) {
    throw evidenceScopeError(
      "CHILD_SCOPE_REINTRODUCES_EXCLUDED_EVIDENCE",
      "A child evidence scope cannot reintroduce evidence excluded by its parent.",
      "childEvidenceScope.included",
      reintroduced,
    );
  }

  if (
    parent.permittedDomains.length
    > 0
  ) {
    const parentDomains =
      new Set(
        parent.permittedDomains.map(
          domain =>
            domain.id,
        ),
      );

    const widenedDomains =
      permittedDomains
        .map(
          domain =>
            domain.id,
        )
        .filter(
          domainId =>
            !parentDomains.has(
              domainId,
            ),
        );

    if (
      widenedDomains.length > 0
    ) {
      throw evidenceScopeError(
        "CHILD_SCOPE_WIDENS_DOMAINS",
        "A child evidence scope cannot add domains outside its parent's permitted domains.",
        "childEvidenceScope.permittedDomains",
        widenedDomains,
      );
    }
  }

  return createEvidenceScope({
    id:
      input.id,

    included,

    excluded,

    permittedDomains,

    closed,

    parentScopeId:
      parent.id,

    createdAt:
      input.createdAt,
  });
}


/**
 * Projection matching the evidence shape currently required by
 * SaiKernelContext.
 *
 * The kernel consumes identifiers, not rich EvidenceReference objects.
 * Keeping this adapter here prevents the kernel from importing observer
 * implementation details.
 */
export function toKernelEvidenceScope(
  scope:
    EvidenceScope,
): {
  readonly included:
    readonly string[];

  readonly excluded:
    readonly string[];

  readonly permittedDomains:
    readonly string[];

  readonly closed:
    boolean;
} {
  assertEvidenceScope(
    scope,
  );

  return Object.freeze({
    included:
      frozenStrings(
        scope.included.map(
          reference =>
            reference.id,
        ),
      ),

    excluded:
      frozenStrings(
        scope.excluded.map(
          reference =>
            reference.id,
        ),
      ),

    permittedDomains:
      frozenStrings(
        scope.permittedDomains.map(
          domain =>
            domain.id,
        ),
      ),

    closed:
      scope.closed,
  });
}


/**
 * Validate factory input.
 */
function validateEvidenceScopeInput(
  input:
    CreateEvidenceScopeInput,
): void {
  if (
    !isOrdinaryRecord(
      input,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_INPUT",
      "Evidence scope input must be an ordinary object.",
    );
  }

  const normalized:
    EvidenceScope = {
      id:
        input.id,

      type:
        EVIDENCE_SCOPE_TYPE,

      included:
        input.included
        ?? [],

      excluded:
        input.excluded
        ?? [],

      permittedDomains:
        input.permittedDomains
        ?? [],

      closed:
        input.closed
        ?? true,

      ...(input.parentScopeId
        !== undefined
        ? {
            parentScopeId:
              input.parentScopeId,
          }
        : {}),

      createdAt:
        input.createdAt,
    };

  assertEvidenceScope(
    normalized,
  );
}


/**
 * Validate one evidence-reference collection.
 */
function validateReferenceCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly EvidenceReference[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_REFERENCE_COLLECTION",
      `${path} must be an array.`,
      path,
    );
  }

  const identifiers:
    string[] = [];

  for (
    const reference
    of value
  ) {
    validateEvidenceReference(
      reference,
      path,
    );

    identifiers.push(
      reference.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    path,
  );
}


/**
 * Validate one evidence reference.
 */
function validateEvidenceReference(
  value:
    unknown,

  path:
    string,
): asserts value is EvidenceReference {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_REFERENCE",
      "Evidence reference must be an ordinary object.",
      path,
    );
  }

  validateRequiredString(
    value.id,
    `${path}.id`,
  );

  if (
    value.domainId
    !== undefined
  ) {
    validateStructuralName(
      value.domainId,
      `${path}.domainId`,
    );
  }

  if (
    value.type !== undefined
  ) {
    validateStructuralName(
      value.type,
      `${path}.type`,
    );
  }

  if (
    value.reference
    !== undefined
  ) {
    validateRequiredString(
      value.reference,
      `${path}.reference`,
    );
  }

  if (
    value.observedAt
    !== undefined
  ) {
    validateTimestamp(
      value.observedAt,
      `${path}.observedAt`,
    );
  }

  if (
    value.recordedAt
    !== undefined
  ) {
    validateTimestamp(
      value.recordedAt,
      `${path}.recordedAt`,
    );
  }

  if (
    value.observedAt !== undefined
    && value.recordedAt
    !== undefined
    && Date.parse(
      value.observedAt,
    )
    > Date.parse(
      value.recordedAt,
    )
  ) {
    throw evidenceScopeError(
      "EVIDENCE_OBSERVED_AFTER_RECORDING",
      "Evidence source time cannot follow its structural recording time.",
      path,
      [
        value.id as string,
      ],
    );
  }
}


/**
 * Validate one evidence-domain collection.
 */
function validateDomainCollection(
  value:
    unknown,

  path:
    string,
): asserts value is readonly EvidenceDomain[] {
  if (
    !Array.isArray(
      value,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_DOMAIN_COLLECTION",
      `${path} must be an array.`,
      path,
    );
  }

  const identifiers:
    string[] = [];

  for (
    const domain
    of value
  ) {
    validateEvidenceDomain(
      domain,
      path,
    );

    identifiers.push(
      domain.id,
    );
  }

  assertUniqueStrings(
    identifiers,
    path,
  );
}


/**
 * Validate one evidence domain.
 */
function validateEvidenceDomain(
  value:
    unknown,

  path:
    string,
): asserts value is EvidenceDomain {
  if (
    !isOrdinaryRecord(
      value,
    )
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_DOMAIN",
      "Evidence domain must be an ordinary object.",
      path,
    );
  }

  validateStructuralName(
    value.id,
    `${path}.id`,
  );

  if (
    value.kind !== undefined
  ) {
    validateStructuralName(
      value.kind,
      `${path}.kind`,
    );
  }

  if (
    value.label !== undefined
  ) {
    validateRequiredString(
      value.label,
      `${path}.label`,
    );
  }

  if (
    value.reference
    !== undefined
  ) {
    validateRequiredString(
      value.reference,
      `${path}.reference`,
    );
  }
}


/**
 * Validate cross-field evidence-scope semantics.
 */
function validateEvidenceScopeSemantics(
  scope:
    EvidenceScope,
): void {
  if (
    scope.parentScopeId
    === scope.id
  ) {
    throw evidenceScopeError(
      "SELF_PARENT_EVIDENCE_SCOPE",
      "Evidence scope cannot be its own parent.",
      "evidenceScope.parentScopeId",
      [
        scope.id,
      ],
    );
  }

  const includedIds =
    scope.included.map(
      reference =>
        reference.id,
    );

  const excludedIds =
    scope.excluded.map(
      reference =>
        reference.id,
    );

  assertNoOverlap(
    includedIds,
    excludedIds,
    "Evidence cannot be both included and excluded.",
    "evidenceScope",
  );

  /*
   * When permitted domains are explicitly declared, every scoped
   * reference that declares a domain must belong to that set.
   *
   * References without domain attribution remain valid because absence
   * of domain metadata is not equivalent to an unauthorized domain.
   */
  if (
    scope.permittedDomains.length
    > 0
  ) {
    const domains =
      new Set(
        scope.permittedDomains.map(
          domain =>
            domain.id,
        ),
      );

    const outsideDomain =
      [
        ...scope.included,
        ...scope.excluded,
      ]
        .filter(
          reference =>
            reference.domainId
            !== undefined
            && !domains.has(
              reference.domainId,
            ),
        )
        .map(
          reference =>
            reference.id,
        );

    if (
      outsideDomain.length > 0
    ) {
      throw evidenceScopeError(
        "EVIDENCE_OUTSIDE_PERMITTED_DOMAIN",
        "Evidence scope contains references assigned to undeclared domains.",
        "evidenceScope.permittedDomains",
        outsideDomain,
      );
    }
  }
}


/**
 * Create one immutable evidence reference.
 */
function createEvidenceReference(
  reference:
    EvidenceReference,
): EvidenceReference {
  return Object.freeze({
    id:
      reference.id,

    ...(reference.domainId
      !== undefined
      ? {
          domainId:
            reference.domainId,
        }
      : {}),

    ...(reference.type !== undefined
      ? {
          type:
            reference.type,
        }
      : {}),

    ...(reference.reference
      !== undefined
      ? {
          reference:
            reference.reference,
        }
      : {}),

    ...(reference.observedAt
      !== undefined
      ? {
          observedAt:
            reference.observedAt,
        }
      : {}),

    ...(reference.recordedAt
      !== undefined
      ? {
          recordedAt:
            reference.recordedAt,
        }
      : {}),
  });
}


/**
 * Create one immutable evidence domain.
 */
function createEvidenceDomain(
  domain:
    EvidenceDomain,
): EvidenceDomain {
  return Object.freeze({
    id:
      domain.id,

    ...(domain.kind !== undefined
      ? {
          kind:
            domain.kind,
        }
      : {}),

    ...(domain.label !== undefined
      ? {
          label:
            domain.label,
        }
      : {}),

    ...(domain.reference
      !== undefined
      ? {
          reference:
            domain.reference,
        }
      : {}),
  });
}


/**
 * Evidence-scope error vocabulary.
 *
 * These failures describe malformed evidence boundaries.
 *
 * They do not mean:
 *
 *   - included evidence is true;
 *   - excluded evidence is false;
 *   - evidence is sufficient;
 *   - evidence is relevant;
 *   - the observer has authority;
 *   - OpenRisk allowed execution.
 */
export type EvidenceScopeErrorCode =
  | "INVALID_EVIDENCE_SCOPE_INPUT"
  | "INVALID_EVIDENCE_SCOPE"
  | "INVALID_EVIDENCE_SCOPE_TYPE"
  | "INVALID_EVIDENCE_SCOPE_CLOSURE"
  | "INVALID_EVIDENCE_REFERENCE_COLLECTION"
  | "INVALID_EVIDENCE_REFERENCE"
  | "INVALID_EVIDENCE_DOMAIN_COLLECTION"
  | "INVALID_EVIDENCE_DOMAIN"
  | "EVIDENCE_OBSERVED_AFTER_RECORDING"
  | "SELF_PARENT_EVIDENCE_SCOPE"
  | "EVIDENCE_OUTSIDE_PERMITTED_DOMAIN"
  | "CLOSED_SCOPE_REOPENED"
  | "CHILD_SCOPE_WIDENS_CLOSED_PARENT"
  | "CHILD_SCOPE_REINTRODUCES_EXCLUDED_EVIDENCE"
  | "CHILD_SCOPE_WIDENS_DOMAINS"
  | "DUPLICATE_EVIDENCE_SCOPE_VALUE"
  | "OVERLAPPING_EVIDENCE_SCOPE_VALUES"
  | "INVALID_EVIDENCE_SCOPE_TIMESTAMP"
  | "INVALID_EVIDENCE_SCOPE_VALUE";


export interface EvidenceScopeErrorOptions {
  readonly code:
    EvidenceScopeErrorCode;

  readonly message:
    string;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  readonly cause?:
    unknown;
}


/**
 * Canonical evidence-scope failure.
 */
export class EvidenceScopeError
  extends Error {

  readonly code:
    EvidenceScopeErrorCode;

  readonly path?:
    string;

  readonly identifiers?:
    readonly string[];

  override readonly cause?:
    unknown;

  constructor(
    options:
      EvidenceScopeErrorOptions,
  ) {
    super(
      options.message,
    );

    this.name =
      "EvidenceScopeError";

    this.code =
      options.code;

    if (
      options.path !== undefined
    ) {
      this.path =
        options.path;
    }

    if (
      options.identifiers
      !== undefined
    ) {
      this.identifiers =
        Object.freeze([
          ...options.identifiers,
        ]);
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
 * Construct a bounded evidence-scope error.
 */
function evidenceScopeError(
  code:
    EvidenceScopeErrorCode,

  message:
    string,

  path?:
    string,

  identifiers?:
    readonly string[],
): EvidenceScopeError {
  return new EvidenceScopeError({
    code,
    message,

    ...(path !== undefined
      ? {
          path,
        }
      : {}),

    ...(identifiers !== undefined
      ? {
          identifiers:
            Object.freeze([
              ...identifiers,
            ]),
        }
      : {}),
  });
}


/**
 * Validate structural-name syntax.
 */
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
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_VALUE",
      `${path} contains unsupported characters.`,
      path,
    );
  }
}


/**
 * Validate a required string.
 */
function validateRequiredString(
  value:
    unknown,

  path:
    string,
): asserts value is string {
  if (
    typeof value !== "string"
    || value.trim().length
    === 0
  ) {
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_VALUE",
      `${path} cannot be empty.`,
      path,
    );
  }
}


/**
 * Validate a timestamp.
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
    throw evidenceScopeError(
      "INVALID_EVIDENCE_SCOPE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path,
    );
  }
}


/**
 * Ensure values are unique.
 */
function assertUniqueStrings(
  values:
    readonly string[],

  path:
    string,
): void {
  const duplicates =
    duplicateValues(
      values,
    );

  if (
    duplicates.length > 0
  ) {
    throw evidenceScopeError(
      "DUPLICATE_EVIDENCE_SCOPE_VALUE",
      `${path} contains duplicate identifiers.`,
      path,
      duplicates,
    );
  }
}


/**
 * Ensure two collections do not overlap.
 */
function assertNoOverlap(
  first:
    readonly string[],

  second:
    readonly string[],

  message:
    string,

  path:
    string,
): void {
  const secondSet =
    new Set(
      second,
    );

  const overlap =
    [
      ...new Set(
        first.filter(
          identifier =>
            secondSet.has(
              identifier,
            ),
        ),
      ),
    ];

  if (
    overlap.length > 0
  ) {
    throw evidenceScopeError(
      "OVERLAPPING_EVIDENCE_SCOPE_VALUES",
      message,
      path,
      overlap,
    );
  }
}


/**
 * Return duplicate values while preserving first duplicate order.
 */
function duplicateValues(
  values:
    readonly string[],
): readonly string[] {
  const seen =
    new Set<string>();

  const duplicates:
    string[] = [];

  for (
    const value
    of values
  ) {
    if (
      seen.has(
        value,
      )
      && !duplicates.includes(
        value,
      )
    ) {
      duplicates.push(
        value,
      );
    }

    seen.add(
      value,
    );
  }

  return duplicates;
}


/**
 * Copy and freeze an already validated string collection.
 */
function frozenStrings(
  values:
    readonly string[],
): readonly string[] {
  return Object.freeze([
    ...values,
  ]);
}


/**
 * Test for an ordinary structural object.
 */
function isOrdinaryRecord(
  value:
    unknown,
): value is Record<
  string,
  unknown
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
 * Freeze ordinary evidence-scope-owned values.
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
