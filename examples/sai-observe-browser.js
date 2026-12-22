// src/sai/kernel.ts
var KERNEL_OPERATORS = Object.freeze([
  "OBSERVE",
  "RELATE",
  "ALIGN",
  "DIFFERENTIATE",
  "RESOLVE",
  "STABILIZE",
  "RECALL"
]);
function createKernel(options) {
  validateOptions(
    options
  );
  const registry = createOperatorRegistry(
    options.operators
  );
  const runtime = Object.freeze({
    now: options.now ?? defaultNow,
    createId: options.createId ?? defaultCreateId
  });
  validateRuntime(
    runtime
  );
  const installedOperators = Object.freeze(
    [...registry.keys()].sort()
  );
  return Object.freeze({
    async execute(request) {
      validateRequest(
        request
      );
      const operator = registry.get(
        request.operator
      );
      if (operator === void 0) {
        throw new SaiKernelError({
          code: "OPERATOR_UNAVAILABLE",
          message: `SAI operator ${request.operator} is not installed.`,
          operator: request.operator,
          requestId: request.id,
          contextId: request.context.id
        });
      }
      try {
        const immutableRequest = deepFreeze(
          cloneKernelRequest(
            request
          )
        );
        const result = await operator.execute(
          immutableRequest,
          runtime
        );
        validateResult(
          result,
          immutableRequest
        );
        const immutableResult = deepFreeze(
          cloneKernelResult(
            result
          )
        );
        if (options.onResult !== void 0) {
          await Promise.resolve(
            options.onResult(
              immutableResult
            )
          ).catch(
            () => {
            }
          );
        }
        return immutableResult;
      } catch (error) {
        const normalized = normalizeKernelError(
          error,
          request
        );
        if (options.onError !== void 0) {
          await Promise.resolve(
            options.onError(
              normalized,
              request
            )
          ).catch(
            () => {
            }
          );
        }
        throw normalized;
      }
    },
    hasOperator(name) {
      return registry.has(
        name
      );
    },
    operators() {
      return installedOperators;
    }
  });
}
function createOperatorRegistry(operators) {
  const registry = /* @__PURE__ */ new Map();
  for (const operator of operators) {
    validateOperator(
      operator
    );
    if (registry.has(
      operator.name
    )) {
      throw new SaiKernelError({
        code: "DUPLICATE_OPERATOR",
        message: `SAI operator ${operator.name} was registered more than once.`,
        operator: operator.name
      });
    }
    registry.set(
      operator.name,
      operator
    );
  }
  return registry;
}
function validateOptions(options) {
  if (options === null || typeof options !== "object") {
    throw new SaiKernelError({
      code: "INVALID_KERNEL_OPTIONS",
      message: "SAI kernel options are required."
    });
  }
  if (!Array.isArray(
    options.operators
  )) {
    throw new SaiKernelError({
      code: "INVALID_KERNEL_OPTIONS",
      message: "SAI kernel operators must be supplied as an array."
    });
  }
}
function validateOperator(operator) {
  if (operator === null || typeof operator !== "object") {
    throw new SaiKernelError({
      code: "INVALID_OPERATOR",
      message: "SAI kernel received an invalid operator."
    });
  }
  if (!isKernelOperatorName(
    operator.name
  )) {
    throw new SaiKernelError({
      code: "INVALID_OPERATOR",
      message: "SAI kernel received an operator outside the canonical vocabulary."
    });
  }
  if (typeof operator.execute !== "function") {
    throw new SaiKernelError({
      code: "INVALID_OPERATOR",
      message: `SAI operator ${operator.name} does not define execute().`,
      operator: operator.name
    });
  }
}
function validateRequest(request) {
  if (request === null || typeof request !== "object") {
    throw new SaiKernelError({
      code: "INVALID_REQUEST",
      message: "SAI kernel request is invalid."
    });
  }
  validateRequiredString(
    request.id,
    "request.id"
  );
  if (!isKernelOperatorName(
    request.operator
  )) {
    throw new SaiKernelError({
      code: "UNKNOWN_OPERATOR",
      message: "SAI kernel request names an unknown operator.",
      requestId: request.id
    });
  }
  validateContext(
    request.context,
    request
  );
  validateAdmission(
    request.admission,
    request
  );
  validateRecordReferences(
    request.inputRecords,
    request
  );
  validateTimestamp(
    request.requestedAt,
    "request.requestedAt",
    request
  );
  if (Date.parse(
    request.admission.authority.verifiedAt
  ) > Date.parse(
    request.requestedAt
  )) {
    throw requestError(
      "INVALID_AUTHORITY_TIME",
      "Authority verification cannot occur after the kernel request was created.",
      request
    );
  }
  if (Date.parse(
    request.admission.risk.classifiedAt
  ) > Date.parse(
    request.requestedAt
  )) {
    throw requestError(
      "INVALID_RISK_TIME",
      "Risk classification cannot occur after the kernel request was created.",
      request
    );
  }
}
function validateContext(context, request) {
  if (context === null || typeof context !== "object") {
    throw requestError(
      "INVALID_CONTEXT",
      "SAI kernel context is invalid.",
      request
    );
  }
  validateRequiredString(
    context.id,
    "context.id"
  );
  validateCorrelationId(
    context.correlationId,
    request
  );
  if (context.parentContextId !== void 0 && context.parentContextId === context.id) {
    throw requestError(
      "SELF_PARENT_CONTEXT",
      "SAI context cannot be its own parent.",
      request
    );
  }
  validateRequiredString(
    context.observer.id,
    "context.observer.id"
  );
  validateRequiredString(
    context.observer.source,
    "context.observer.source"
  );
  validateRequiredString(
    context.objective.id,
    "context.objective.id"
  );
  validateRequiredString(
    context.objective.description,
    "context.objective.description"
  );
  assertUniqueStrings(
    context.objective.scope,
    "objective scope",
    request
  );
  assertUniqueStrings(
    context.objective.outOfScope,
    "objective exclusions",
    request
  );
  assertNoOverlap(
    context.objective.scope,
    context.objective.outOfScope,
    "Objective scope and exclusions overlap.",
    request
  );
  validateRegime(
    context.regime,
    request
  );
  validateEvidenceScope(
    context.evidence,
    request
  );
  assertUniqueStrings(
    context.labels,
    "context labels",
    request
  );
  validateTimestamp(
    context.receivedAt,
    "context.receivedAt",
    request
  );
  if (Date.parse(
    context.receivedAt
  ) > Date.parse(
    request.requestedAt
  )) {
    throw requestError(
      "INVALID_CONTEXT_TIME",
      "Context receipt cannot occur after the kernel request.",
      request
    );
  }
}
function validateRegime(regime, request) {
  validateRequiredString(
    regime.id,
    "context.regime.id"
  );
  if (typeof regime.rtt !== "boolean") {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime RTT declaration must be boolean.",
      request
    );
  }
  if (regime.coherence !== "declared" && regime.coherence !== "derived" && regime.coherence !== "unknown") {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime coherence state is invalid.",
      request
    );
  }
  if (regime.drift !== "bounded" && regime.drift !== "unbounded" && regime.drift !== "unknown") {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime drift state is invalid.",
      request
    );
  }
  if (regime.paradox !== "structural" && regime.paradox !== "operational" && regime.paradox !== "none" && regime.paradox !== "unknown") {
    throw requestError(
      "INVALID_REGIME",
      "SAI regime paradox state is invalid.",
      request
    );
  }
  for (const [name, value] of Object.entries(
    regime.dimensions
  )) {
    validateRequiredString(
      name,
      "regime dimension name"
    );
    if (typeof value !== "string" && typeof value !== "number" && typeof value !== "boolean") {
      throw requestError(
        "INVALID_REGIME",
        `Regime dimension ${name} has an unsupported value.`,
        request
      );
    }
    if (typeof value === "number" && !Number.isFinite(
      value
    )) {
      throw requestError(
        "INVALID_REGIME",
        `Regime dimension ${name} must be finite.`,
        request
      );
    }
  }
}
function validateEvidenceScope(evidence, request) {
  assertUniqueStrings(
    evidence.included,
    "included evidence",
    request
  );
  assertUniqueStrings(
    evidence.excluded,
    "excluded evidence",
    request
  );
  assertUniqueStrings(
    evidence.permittedDomains,
    "permitted evidence domains",
    request
  );
  assertNoOverlap(
    evidence.included,
    evidence.excluded,
    "Evidence cannot be both included and excluded.",
    request
  );
}
function validateAdmission(admission, request) {
  if (admission.authority.status !== "verified") {
    throw requestError(
      "AUTHORITY_NOT_VERIFIED",
      "SAI kernel requires verified authority.",
      request
    );
  }
  validateRequiredString(
    admission.authority.subject,
    "admission.authority.subject"
  );
  validateRequiredString(
    admission.authority.verifier,
    "admission.authority.verifier"
  );
  validateTimestamp(
    admission.authority.verifiedAt,
    "admission.authority.verifiedAt",
    request
  );
  assertUniqueStrings(
    admission.authority.scopes,
    "verified authority scopes",
    request
  );
  if (admission.authority.subject !== request.context.observer.id) {
    throw requestError(
      "AUTHORITY_SUBJECT_MISMATCH",
      "Verified authority applies to another observer.",
      request
    );
  }
  if (admission.risk.status !== "allowed") {
    throw requestError(
      "RISK_NOT_ALLOWED",
      "SAI kernel requires an allowed OpenRisk decision.",
      request
    );
  }
  validateRequiredString(
    admission.risk.classifier,
    "admission.risk.classifier"
  );
  validateTimestamp(
    admission.risk.classifiedAt,
    "admission.risk.classifiedAt",
    request
  );
  assertUniqueStrings(
    admission.risk.surfaces,
    "effective consequence surfaces",
    request
  );
  if (admission.risk.reviewId !== void 0 && admission.authority.reviewId !== admission.risk.reviewId) {
    throw requestError(
      "REVIEW_ADMISSION_MISMATCH",
      "Authority and risk admissions do not identify the same review.",
      request
    );
  }
}
function validateRecordReferences(references, request) {
  const identifiers = /* @__PURE__ */ new Set();
  for (const reference of references) {
    validateRequiredString(
      reference.id,
      "input record identifier"
    );
    if (identifiers.has(
      reference.id
    )) {
      throw requestError(
        "DUPLICATE_INPUT_RECORD",
        `Input record ${reference.id} was declared more than once.`,
        request
      );
    }
    identifiers.add(
      reference.id
    );
    if (!isRecordType(
      reference.type
    )) {
      throw requestError(
        "INVALID_INPUT_RECORD_TYPE",
        `Input record ${reference.id} has an unsupported type.`,
        request
      );
    }
  }
}
function validateResult(result, request) {
  if (result === null || typeof result !== "object") {
    throw requestError(
      "INVALID_OPERATOR_RESULT",
      "SAI operator returned an invalid result.",
      request
    );
  }
  if (result.requestId !== request.id) {
    throw requestError(
      "RESULT_REQUEST_MISMATCH",
      "SAI operator returned a result for another request.",
      request
    );
  }
  if (result.operator !== request.operator) {
    throw requestError(
      "RESULT_OPERATOR_MISMATCH",
      "SAI operator returned another operator identity.",
      request
    );
  }
  if (result.contextId !== request.context.id) {
    throw requestError(
      "RESULT_CONTEXT_MISMATCH",
      "SAI operator returned a result for another context.",
      request
    );
  }
  if (result.status !== "completed" && result.status !== "rejected") {
    throw requestError(
      "INVALID_RESULT_STATUS",
      "SAI operator returned an unsupported result status.",
      request
    );
  }
  if (result.status === "rejected" && result.outcome !== "rejected") {
    throw requestError(
      "REJECTED_RESULT_MISMATCH",
      "A rejected kernel result must retain rejected outcome.",
      request
    );
  }
  validateTimestamp(
    result.completedAt,
    "result.completedAt",
    request
  );
  if (Date.parse(
    result.completedAt
  ) < Date.parse(
    request.requestedAt
  )) {
    throw requestError(
      "INVALID_RESULT_TIME",
      "SAI operator completed before its request.",
      request
    );
  }
  assertUniqueStrings(
    result.consumedRecordIds,
    "consumed record identifiers",
    request
  );
  assertUniqueStrings(
    result.unknowns,
    "result unknowns",
    request
  );
  assertUniqueStrings(
    result.conflicts,
    "result conflicts",
    request
  );
  validateConsumedRecords(
    result.consumedRecordIds,
    request
  );
  validateOutputRecords(
    result.outputRecords,
    request
  );
}
function validateConsumedRecords(identifiers, request) {
  const admittedIdentifiers = /* @__PURE__ */ new Set([
    ...request.inputRecords.map(
      (reference) => reference.id
    ),
    ...request.context.evidence.included
  ]);
  for (const identifier of identifiers) {
    if (!admittedIdentifiers.has(
      identifier
    )) {
      throw requestError(
        "UNDECLARED_CONSUMED_RECORD",
        `SAI operator consumed undeclared record ${identifier}.`,
        request
      );
    }
    if (request.context.evidence.excluded.includes(
      identifier
    )) {
      throw requestError(
        "EXCLUDED_RECORD_CONSUMED",
        `SAI operator consumed excluded record ${identifier}.`,
        request
      );
    }
  }
}
function validateOutputRecords(records, request) {
  const outputIds = /* @__PURE__ */ new Set();
  for (const record of records) {
    validateRequiredString(
      record.id,
      "output record identifier"
    );
    if (outputIds.has(
      record.id
    )) {
      throw requestError(
        "DUPLICATE_OUTPUT_RECORD",
        `SAI operator produced duplicate output record ${record.id}.`,
        request
      );
    }
    outputIds.add(
      record.id
    );
    if (!isRecordType(
      record.type
    )) {
      throw requestError(
        "INVALID_OUTPUT_RECORD_TYPE",
        `Output record ${record.id} has an unsupported type.`,
        request
      );
    }
    assertUniqueStrings(
      record.parentIds,
      `output record ${record.id} parent identifiers`,
      request
    );
    assertUniqueStrings(
      record.evidenceIds,
      `output record ${record.id} evidence identifiers`,
      request
    );
    if (record.parentIds.includes(
      record.id
    )) {
      throw requestError(
        "SELF_PARENT_OUTPUT_RECORD",
        `Output record ${record.id} cannot be its own parent.`,
        request
      );
    }
    for (const evidenceId of record.evidenceIds) {
      if (request.context.evidence.excluded.includes(
        evidenceId
      )) {
        throw requestError(
          "EXCLUDED_OUTPUT_EVIDENCE",
          `Output record ${record.id} references excluded evidence ${evidenceId}.`,
          request
        );
      }
    }
  }
}
function validateRuntime(runtime) {
  const now2 = runtime.now();
  if (Number.isNaN(
    Date.parse(
      now2
    )
  )) {
    throw new SaiKernelError({
      code: "INVALID_RUNTIME_CLOCK",
      message: "SAI kernel clock returned an invalid timestamp."
    });
  }
  const identifier = runtime.createId(
    "kernel"
  );
  validateRequiredString(
    identifier,
    "kernel runtime identifier"
  );
}
function normalizeKernelError(error, request) {
  if (error instanceof SaiKernelError) {
    return error;
  }
  return new SaiKernelError({
    code: "OPERATOR_EXECUTION_FAILED",
    message: `SAI operator ${request.operator} could not complete.`,
    operator: request.operator,
    requestId: request.id,
    contextId: request.context.id,
    cause: error
  });
}
function requestError(code, message, request) {
  return new SaiKernelError({
    code,
    message,
    operator: request.operator,
    requestId: request.id,
    contextId: request.context.id
  });
}
var SaiKernelError = class extends Error {
  code;
  operator;
  requestId;
  contextId;
  cause;
  constructor(options) {
    super(
      options.message
    );
    this.name = "SaiKernelError";
    this.code = options.code;
    if (options.operator !== void 0) {
      this.operator = options.operator;
    }
    if (options.requestId !== void 0) {
      this.requestId = options.requestId;
    }
    if (options.contextId !== void 0) {
      this.contextId = options.contextId;
    }
    if (options.cause !== void 0) {
      this.cause = options.cause;
    }
  }
};
function cloneKernelRequest(request) {
  return {
    id: request.id,
    operator: request.operator,
    context: {
      id: request.context.id,
      correlationId: request.context.correlationId,
      ...request.context.parentContextId !== void 0 ? {
        parentContextId: request.context.parentContextId
      } : {},
      observer: {
        ...request.context.observer
      },
      objective: {
        ...request.context.objective,
        scope: [
          ...request.context.objective.scope
        ],
        outOfScope: [
          ...request.context.objective.outOfScope
        ]
      },
      regime: {
        ...request.context.regime,
        dimensions: {
          ...request.context.regime.dimensions
        }
      },
      evidence: {
        ...request.context.evidence,
        included: [
          ...request.context.evidence.included
        ],
        excluded: [
          ...request.context.evidence.excluded
        ],
        permittedDomains: [
          ...request.context.evidence.permittedDomains
        ]
      },
      epistemicStatus: request.context.epistemicStatus,
      labels: [
        ...request.context.labels
      ],
      receivedAt: request.context.receivedAt
    },
    admission: {
      authority: {
        ...request.admission.authority,
        scopes: [
          ...request.admission.authority.scopes
        ]
      },
      risk: {
        ...request.admission.risk,
        surfaces: [
          ...request.admission.risk.surfaces
        ]
      }
    },
    input: request.input,
    inputRecords: request.inputRecords.map(
      (reference) => ({
        ...reference
      })
    ),
    requestedAt: request.requestedAt
  };
}
function cloneKernelResult(result) {
  return {
    requestId: result.requestId,
    operator: result.operator,
    contextId: result.contextId,
    status: result.status,
    outcome: result.outcome,
    output: result.output,
    outputRecords: result.outputRecords.map(
      (record) => ({
        ...record,
        parentIds: [
          ...record.parentIds
        ],
        evidenceIds: [
          ...record.evidenceIds
        ]
      })
    ),
    consumedRecordIds: [
      ...result.consumedRecordIds
    ],
    unknowns: [
      ...result.unknowns
    ],
    conflicts: [
      ...result.conflicts
    ],
    completedAt: result.completedAt
  };
}
function isKernelOperatorName(value) {
  return typeof value === "string" && KERNEL_OPERATORS.includes(
    value
  );
}
function isRecordType(value) {
  switch (value) {
    case "observation":
    case "relation":
    case "state":
    case "decision":
    case "operation":
    case "branch":
    case "alignment":
    case "differentiation":
    case "resolution":
    case "lineage":
    case "candidate":
      return true;
    default:
      return false;
  }
}
function validateCorrelationId(value, request) {
  if (value.length === 0 || value.length > 128 || !/^[A-Za-z0-9._:-]+$/.test(
    value
  )) {
    throw requestError(
      "INVALID_CORRELATION_ID",
      "SAI context contains an invalid correlation identifier.",
      request
    );
  }
}
function validateTimestamp(value, field, request) {
  if (Number.isNaN(
    Date.parse(
      value
    )
  )) {
    throw requestError(
      "INVALID_REQUEST",
      `${field} is not a valid timestamp.`,
      request
    );
  }
}
function validateRequiredString(value, field) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new SaiKernelError({
      code: "INVALID_REQUEST",
      message: `${field} cannot be empty.`
    });
  }
}
function assertUniqueStrings(values, label, request) {
  for (const value of values) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw requestError(
        "INVALID_REQUEST",
        `${label} cannot contain empty values.`,
        request
      );
    }
  }
  if (new Set(
    values
  ).size !== values.length) {
    throw requestError(
      "INVALID_REQUEST",
      `${label} must be unique.`,
      request
    );
  }
}
function assertNoOverlap(first, second, message, request) {
  const secondSet = new Set(
    second
  );
  const overlap = first.find(
    (value) => secondSet.has(
      value
    )
  );
  if (overlap !== void 0) {
    throw requestError(
      "INVALID_REQUEST",
      `${message} Conflicting identifier: ${overlap}`,
      request
    );
  }
}
function defaultNow() {
  return (/* @__PURE__ */ new Date()).toISOString();
}
function defaultCreateId(prefix) {
  validateRequiredString(
    prefix,
    "identifier prefix"
  );
  return `${prefix}_${crypto.randomUUID()}`;
}
function deepFreeze(value) {
  if (value === null || typeof value !== "object") {
    return value;
  }
  const prototype = Object.getPrototypeOf(
    value
  );
  if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) {
    return value;
  }
  for (const child of Object.values(
    value
  )) {
    deepFreeze(
      child
    );
  }
  return Object.freeze(
    value
  );
}

// src/sai/operators/operator.ts
function createSaiOperator(input) {
  validateOperatorDefinition(
    input
  );
  return Object.freeze({
    name: input.name,
    execute: input.execute
  });
}
function toKernelOperator(operator) {
  validateInstalledOperator(
    operator
  );
  return Object.freeze({
    name: operator.name,
    execute(request, runtime) {
      if (request.operator !== operator.name) {
        throw new SaiOperatorError({
          code: "OPERATOR_REQUEST_MISMATCH",
          message: `Operator ${operator.name} cannot execute request for ${request.operator}.`,
          operator: operator.name,
          requestId: request.id,
          contextId: request.context.id
        });
      }
      return operator.execute(
        request,
        runtime
      );
    }
  });
}
function assertOperatorResult(operator, request, result) {
  if (result === null || typeof result !== "object") {
    throw operatorError(
      "INVALID_OPERATOR_RESULT",
      "Operator returned an invalid result.",
      operator.name,
      request
    );
  }
  if (result.requestId !== request.id) {
    throw operatorError(
      "RESULT_REQUEST_MISMATCH",
      "Operator result belongs to another request.",
      operator.name,
      request
    );
  }
  if (result.operator !== operator.name) {
    throw operatorError(
      "RESULT_OPERATOR_MISMATCH",
      "Operator result carries another operator identity.",
      operator.name,
      request
    );
  }
  if (result.contextId !== request.context.id) {
    throw operatorError(
      "RESULT_CONTEXT_MISMATCH",
      "Operator result belongs to another context.",
      operator.name,
      request
    );
  }
  if (result.status !== "completed" && result.status !== "rejected") {
    throw operatorError(
      "INVALID_OPERATOR_RESULT_STATUS",
      "Operator result has an unsupported status.",
      operator.name,
      request
    );
  }
  if (result.status === "rejected" && result.outcome !== "rejected") {
    throw operatorError(
      "REJECTED_RESULT_MISMATCH",
      "A rejected operator result must retain rejected outcome.",
      operator.name,
      request
    );
  }
  validateTimestamp2(
    result.completedAt,
    "result.completedAt",
    operator.name,
    request
  );
  if (Date.parse(
    result.completedAt
  ) < Date.parse(
    request.requestedAt
  )) {
    throw operatorError(
      "RESULT_BEFORE_REQUEST",
      "Operator result cannot complete before its request.",
      operator.name,
      request
    );
  }
  assertUniqueStrings2(
    result.consumedRecordIds,
    "result.consumedRecordIds",
    operator.name,
    request
  );
  assertUniqueStrings2(
    result.unknowns,
    "result.unknowns",
    operator.name,
    request
  );
  assertUniqueStrings2(
    result.conflicts,
    "result.conflicts",
    operator.name,
    request
  );
  validateConsumption(
    result.consumedRecordIds,
    request,
    operator.name
  );
  validateOutputRecords2(
    result.outputRecords,
    request,
    operator.name
  );
}
function completeOperatorResult(request, runtime, input) {
  const result = Object.freeze({
    requestId: request.id,
    operator: request.operator,
    contextId: request.context.id,
    status: "completed",
    outcome: input.outcome,
    output: input.output,
    outputRecords: freezeOutputRecords(
      input.outputRecords ?? []
    ),
    consumedRecordIds: frozenStrings(
      input.consumedRecordIds ?? []
    ),
    unknowns: frozenStrings(
      input.unknowns ?? []
    ),
    conflicts: frozenStrings(
      input.conflicts ?? []
    ),
    completedAt: runtime.now()
  });
  assertOperatorResult(
    {
      name: request.operator,
      execute: () => result
    },
    request,
    result
  );
  return result;
}
function createOperatorOutputRecord(input) {
  validateRequiredString2(
    input.id,
    "outputRecord.id"
  );
  assertUniquePlainStrings(
    input.parentIds ?? [],
    "outputRecord.parentIds"
  );
  assertUniquePlainStrings(
    input.evidenceIds ?? [],
    "outputRecord.evidenceIds"
  );
  if ((input.parentIds ?? []).includes(
    input.id
  )) {
    throw new SaiOperatorError({
      code: "SELF_PARENT_OUTPUT_RECORD",
      message: `Output record ${input.id} cannot be its own parent.`
    });
  }
  return deepFreeze2({
    id: input.id,
    type: input.type,
    epistemicStatus: input.epistemicStatus,
    content: input.content,
    parentIds: frozenStrings(
      input.parentIds ?? []
    ),
    evidenceIds: frozenStrings(
      input.evidenceIds ?? []
    )
  });
}
function canOperatorConsumeRecord(request, recordId) {
  validateRequiredString2(
    recordId,
    "recordId"
  );
  if (request.context.evidence.excluded.includes(
    recordId
  )) {
    return false;
  }
  return request.inputRecords.some(
    (reference) => reference.id === recordId
  ) || request.context.evidence.included.includes(
    recordId
  );
}
var SaiOperatorError = class extends Error {
  code;
  operator;
  requestId;
  contextId;
  path;
  identifiers;
  cause;
  constructor(options) {
    super(
      options.message
    );
    this.name = "SaiOperatorError";
    this.code = options.code;
    if (options.operator !== void 0) {
      this.operator = options.operator;
    }
    if (options.requestId !== void 0) {
      this.requestId = options.requestId;
    }
    if (options.contextId !== void 0) {
      this.contextId = options.contextId;
    }
    if (options.path !== void 0) {
      this.path = options.path;
    }
    if (options.identifiers !== void 0) {
      this.identifiers = Object.freeze([
        ...options.identifiers
      ]);
    }
    if (options.cause !== void 0) {
      this.cause = options.cause;
    }
  }
};
function validateOperatorDefinition(input) {
  if (input === null || typeof input !== "object") {
    throw new SaiOperatorError({
      code: "INVALID_OPERATOR_DEFINITION",
      message: "SAI operator definition must be an object."
    });
  }
  validateOperatorName(
    input.name
  );
  if (typeof input.execute !== "function") {
    throw new SaiOperatorError({
      code: "INVALID_OPERATOR_EXECUTE",
      message: `SAI operator ${input.name} must define execute().`,
      operator: input.name
    });
  }
}
function validateInstalledOperator(operator) {
  if (operator === null || typeof operator !== "object") {
    throw new SaiOperatorError({
      code: "INVALID_OPERATOR_DEFINITION",
      message: "Installed SAI operator must be an object."
    });
  }
  validateOperatorName(
    operator.name
  );
  if (typeof operator.execute !== "function") {
    throw new SaiOperatorError({
      code: "INVALID_OPERATOR_EXECUTE",
      message: `SAI operator ${operator.name} must define execute().`,
      operator: operator.name
    });
  }
}
function validateOperatorName(value) {
  switch (value) {
    case "OBSERVE":
    case "RELATE":
    case "ALIGN":
    case "DIFFERENTIATE":
    case "RESOLVE":
    case "STABILIZE":
    case "RECALL":
      return;
    default:
      throw new SaiOperatorError({
        code: "INVALID_OPERATOR_NAME",
        message: "Operator lies outside the canonical SAI kernel grammar."
      });
  }
}
function validateConsumption(identifiers, request, operator) {
  for (const identifier of identifiers) {
    if (request.context.evidence.excluded.includes(
      identifier
    )) {
      throw operatorError(
        "EXCLUDED_CONSUMED_RECORD",
        `Operator ${operator} consumed excluded record ${identifier}.`,
        operator,
        request,
        "result.consumedRecordIds",
        [
          identifier
        ]
      );
    }
    if (!canOperatorConsumeRecord(
      request,
      identifier
    )) {
      throw operatorError(
        "UNDECLARED_CONSUMED_RECORD",
        `Operator ${operator} consumed undeclared record ${identifier}.`,
        operator,
        request,
        "result.consumedRecordIds",
        [
          identifier
        ]
      );
    }
  }
}
function validateOutputRecords2(records, request, operator) {
  const outputIds = /* @__PURE__ */ new Set();
  for (const record of records) {
    validateRequiredString2(
      record.id,
      "result.outputRecords.id"
    );
    if (outputIds.has(
      record.id
    )) {
      throw operatorError(
        "DUPLICATE_OUTPUT_RECORD",
        `Operator ${operator} produced duplicate output record ${record.id}.`,
        operator,
        request,
        "result.outputRecords",
        [
          record.id
        ]
      );
    }
    outputIds.add(
      record.id
    );
    assertUniqueStrings2(
      record.parentIds,
      "result.outputRecords.parentIds",
      operator,
      request
    );
    assertUniqueStrings2(
      record.evidenceIds,
      "result.outputRecords.evidenceIds",
      operator,
      request
    );
    if (record.parentIds.includes(
      record.id
    )) {
      throw operatorError(
        "SELF_PARENT_OUTPUT_RECORD",
        `Output record ${record.id} cannot be its own parent.`,
        operator,
        request,
        "result.outputRecords.parentIds",
        [
          record.id
        ]
      );
    }
    const excludedEvidence = record.evidenceIds.filter(
      (evidenceId) => request.context.evidence.excluded.includes(
        evidenceId
      )
    );
    if (excludedEvidence.length > 0) {
      throw operatorError(
        "EXCLUDED_OUTPUT_EVIDENCE",
        `Output record ${record.id} references excluded evidence.`,
        operator,
        request,
        "result.outputRecords.evidenceIds",
        excludedEvidence
      );
    }
  }
}
function freezeOutputRecords(records) {
  return Object.freeze(
    records.map(
      (record) => deepFreeze2({
        id: record.id,
        type: record.type,
        epistemicStatus: record.epistemicStatus,
        content: record.content,
        parentIds: frozenStrings(
          record.parentIds
        ),
        evidenceIds: frozenStrings(
          record.evidenceIds
        )
      })
    )
  );
}
function operatorError(code, message, operator, request, path, identifiers) {
  return new SaiOperatorError({
    code,
    message,
    operator,
    requestId: request.id,
    contextId: request.context.id,
    ...path !== void 0 ? {
      path
    } : {},
    ...identifiers !== void 0 ? {
      identifiers: Object.freeze([
        ...identifiers
      ])
    } : {}
  });
}
function validateTimestamp2(value, path, operator, request) {
  if (typeof value !== "string" || Number.isNaN(
    Date.parse(
      value
    )
  )) {
    throw operatorError(
      "INVALID_OPERATOR_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      operator,
      request,
      path
    );
  }
}
function assertUniqueStrings2(values, path, operator, request) {
  for (const value of values) {
    if (typeof value !== "string" || value.trim().length === 0) {
      throw operatorError(
        "INVALID_OPERATOR_VALUE",
        `${path} contains an empty value.`,
        operator,
        request,
        path
      );
    }
  }
  const duplicates = duplicateValues(
    values
  );
  if (duplicates.length > 0) {
    throw operatorError(
      "DUPLICATE_OPERATOR_VALUE",
      `${path} contains duplicate identifiers.`,
      operator,
      request,
      path,
      duplicates
    );
  }
}
function assertUniquePlainStrings(values, path) {
  for (const value of values) {
    validateRequiredString2(
      value,
      path
    );
  }
  const duplicates = duplicateValues(
    values
  );
  if (duplicates.length > 0) {
    throw new SaiOperatorError({
      code: "DUPLICATE_OPERATOR_VALUE",
      message: `${path} contains duplicate identifiers.`,
      path,
      identifiers: duplicates
    });
  }
}
function validateRequiredString2(value, path) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new SaiOperatorError({
      code: "INVALID_OPERATOR_VALUE",
      message: `${path} cannot be empty.`,
      path
    });
  }
}
function duplicateValues(values) {
  const seen = /* @__PURE__ */ new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(
      value
    ) && !duplicates.includes(
      value
    )) {
      duplicates.push(
        value
      );
    }
    seen.add(
      value
    );
  }
  return duplicates;
}
function frozenStrings(values) {
  return Object.freeze([
    ...values
  ]);
}
function deepFreeze2(value) {
  if (value === null || typeof value !== "object") {
    return value;
  }
  const prototype = Object.getPrototypeOf(
    value
  );
  if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) {
    return value;
  }
  for (const child of Object.values(
    value
  )) {
    deepFreeze2(
      child
    );
  }
  return Object.freeze(
    value
  );
}

// src/sai/vocabulary.ts
var SAI_OPERATORS = Object.freeze([
  "OBSERVE",
  "RELATE",
  "ALIGN",
  "DIFFERENTIATE",
  "RESOLVE",
  "STABILIZE",
  "RECALL"
]);
var SAI_EPISTEMIC_STATES = Object.freeze([
  "observed",
  "declared",
  "inferred",
  "generated",
  "unknown"
]);
var SAI_CONSEQUENCE_LEVELS = Object.freeze([
  "C0",
  "C1",
  "C2",
  "C3",
  "C4",
  "C5",
  "C6"
]);
var SAI_RECORD_TYPES = Object.freeze([
  "observation",
  "relation",
  "state",
  "decision",
  "operation",
  "branch",
  "alignment",
  "differentiation",
  "resolution",
  "lineage",
  "candidate"
]);
var SAI_OBSERVER_KINDS = Object.freeze([
  "human",
  "service",
  "tool",
  "model",
  "system",
  "unknown"
]);
var SAI_COHERENCE_STATES = Object.freeze([
  "declared",
  "derived",
  "unknown"
]);
var SAI_DRIFT_STATES = Object.freeze([
  "bounded",
  "unbounded",
  "unknown"
]);
var SAI_PARADOX_STATES = Object.freeze([
  "structural",
  "operational",
  "none",
  "unknown"
]);
var SAI_RESULT_STATUSES = Object.freeze([
  "completed",
  "rejected"
]);
var SAI_RESULT_OUTCOMES = Object.freeze([
  "recorded",
  "aligned",
  "misaligned",
  "differentiated",
  "resolved",
  "partially-resolved",
  "branched",
  "deferred",
  "stabilized",
  "conditionally-stabilized",
  "recalled",
  "inconclusive",
  "rejected",
  "no-result"
]);
var SAI_RECORD_LIFECYCLE_STATES = Object.freeze([
  "active",
  "recorded",
  "stable",
  "conditionally-stable",
  "historical",
  "preserved",
  "superseded",
  "rejected",
  "revoked",
  "expired",
  "unresolved"
]);
var SAI_LINEAGE_RELATIONS = Object.freeze([
  "derived-from",
  "generated-by",
  "observed-from",
  "relates",
  "evaluates",
  "resolves",
  "stabilizes",
  "supersedes",
  "superseded-by",
  "branches-from",
  "preserves",
  "rejects",
  "annotates",
  "references"
]);
var SAI_VOCABULARY = Object.freeze({
  operators: Object.freeze({
    name: "operators",
    values: SAI_OPERATORS
  }),
  epistemicStates: Object.freeze({
    name: "epistemic-states",
    values: SAI_EPISTEMIC_STATES
  }),
  consequenceLevels: Object.freeze({
    name: "consequence-levels",
    values: SAI_CONSEQUENCE_LEVELS
  }),
  recordTypes: Object.freeze({
    name: "record-types",
    values: SAI_RECORD_TYPES
  }),
  observerKinds: Object.freeze({
    name: "observer-kinds",
    values: SAI_OBSERVER_KINDS
  }),
  coherenceStates: Object.freeze({
    name: "coherence-states",
    values: SAI_COHERENCE_STATES
  }),
  driftStates: Object.freeze({
    name: "drift-states",
    values: SAI_DRIFT_STATES
  }),
  paradoxStates: Object.freeze({
    name: "paradox-states",
    values: SAI_PARADOX_STATES
  }),
  resultStatuses: Object.freeze({
    name: "result-statuses",
    values: SAI_RESULT_STATUSES
  }),
  resultOutcomes: Object.freeze({
    name: "result-outcomes",
    values: SAI_RESULT_OUTCOMES
  }),
  recordLifecycleStates: Object.freeze({
    name: "record-lifecycle-states",
    values: SAI_RECORD_LIFECYCLE_STATES
  }),
  lineageRelations: Object.freeze({
    name: "lineage-relations",
    values: SAI_LINEAGE_RELATIONS
  })
});
function isSaiEpistemicState(value) {
  return includesVocabularyValue(
    SAI_EPISTEMIC_STATES,
    value
  );
}
function isSaiObserverKind(value) {
  return includesVocabularyValue(
    SAI_OBSERVER_KINDS,
    value
  );
}
function includesVocabularyValue(vocabulary, value) {
  return typeof value === "string" && vocabulary.includes(
    value
  );
}

// src/sai/records/observation.ts
var OBSERVATION_RECORD_TYPE = "observation";
var OBSERVATION_STATUSES = Object.freeze([
  "recorded",
  "historical",
  "superseded",
  "rejected"
]);
var OBSERVATION_SOURCE_KINDS = Object.freeze([
  "human",
  "service",
  "tool",
  "model",
  "system",
  "external",
  "unknown"
]);
var OBSERVATION_EPISTEMIC_STATES = Object.freeze([
  "observed",
  "declared",
  "generated",
  "unknown"
]);
var OBSERVATION_PARENT_RELATIONS = Object.freeze([
  "observed-from",
  "generated-from",
  "imported-from",
  "corrects",
  "references"
]);
function createObservationRecord(input) {
  validateObservationInput(
    input
  );
  const evidence = Object.freeze({
    included: uniqueFrozenStrings(
      input.evidence?.included ?? []
    ),
    excluded: uniqueFrozenStrings(
      input.evidence?.excluded ?? []
    ),
    permittedDomains: uniqueFrozenStrings(
      input.evidence?.permittedDomains ?? []
    ),
    closed: input.evidence?.closed ?? true
  });
  const lineage = Object.freeze({
    recordId: input.lineage.recordId,
    operationId: input.lineage.operationId,
    contextId: input.lineage.contextId,
    parents: Object.freeze(
      (input.lineage.parents ?? []).map(
        (parent) => Object.freeze({
          id: parent.id,
          relation: parent.relation
        })
      )
    ),
    supersedes: uniqueFrozenStrings(
      input.lineage.supersedes ?? []
    ),
    supersededBy: uniqueFrozenStrings(
      input.lineage.supersededBy ?? []
    )
  });
  const record = {
    id: input.id,
    type: OBSERVATION_RECORD_TYPE,
    status: input.status ?? "recorded",
    epistemicStatus: input.epistemicStatus,
    source: Object.freeze({
      kind: input.source.kind,
      id: input.source.id,
      ...input.source.reference !== void 0 ? {
        reference: input.source.reference
      } : {}
    }),
    observer: Object.freeze({
      id: input.observer.id,
      kind: input.observer.kind,
      source: input.observer.source,
      ...input.observer.label !== void 0 ? {
        label: input.observer.label
      } : {}
    }),
    content: freezeOrdinaryValue(
      input.content
    ),
    evidence,
    metadata: freezeOrdinaryValue(
      cloneMetadata(
        input.metadata ?? {}
      )
    ),
    labels: uniqueFrozenStrings(
      input.labels ?? []
    ),
    ...input.observedAt !== void 0 ? {
      observedAt: input.observedAt
    } : {},
    recordedAt: input.recordedAt,
    lineage
  };
  return freezeOrdinaryValue(
    record
  );
}
function isObservationStatus(value) {
  return typeof value === "string" && OBSERVATION_STATUSES.includes(
    value
  );
}
function isObservationSourceKind(value) {
  return typeof value === "string" && OBSERVATION_SOURCE_KINDS.includes(
    value
  );
}
function isObservationEpistemicStatus(value) {
  return isSaiEpistemicState(
    value
  ) && OBSERVATION_EPISTEMIC_STATES.includes(
    value
  );
}
function isObservationParentRelation(value) {
  return typeof value === "string" && OBSERVATION_PARENT_RELATIONS.includes(
    value
  );
}
function validateObservationInput(input) {
  if (!isOrdinaryRecord(
    input
  )) {
    throw observationError(
      "INVALID_OBSERVATION_INPUT",
      "Observation input must be an ordinary object."
    );
  }
  validateRequiredString3(
    input.id,
    "observation.id"
  );
  if (input.status !== void 0 && !isObservationStatus(
    input.status
  )) {
    throw observationError(
      "INVALID_OBSERVATION_STATUS",
      "Observation input has an unsupported lifecycle status.",
      "observation.status"
    );
  }
  if (!isObservationEpistemicStatus(
    input.epistemicStatus
  )) {
    throw observationError(
      "INVALID_OBSERVATION_EPISTEMIC_STATUS",
      "Observation input has an unsupported epistemic status.",
      "observation.epistemicStatus"
    );
  }
  validateSource(
    input.source
  );
  validateObserver(
    input.observer
  );
  if (!Object.prototype.hasOwnProperty.call(
    input,
    "content"
  )) {
    throw observationError(
      "OBSERVATION_CONTENT_REQUIRED",
      "Observation content is required.",
      "observation.content"
    );
  }
  validateEvidenceScope2({
    included: input.evidence?.included ?? [],
    excluded: input.evidence?.excluded ?? [],
    permittedDomains: input.evidence?.permittedDomains ?? [],
    closed: input.evidence?.closed ?? true
  });
  validateMetadata(
    input.metadata ?? {}
  );
  validateStringCollection(
    input.labels ?? [],
    "observation.labels"
  );
  if (input.observedAt !== void 0) {
    validateTimestamp3(
      input.observedAt,
      "observation.observedAt"
    );
  }
  validateTimestamp3(
    input.recordedAt,
    "observation.recordedAt"
  );
  validateLineage(
    {
      recordId: input.lineage.recordId,
      operationId: input.lineage.operationId,
      contextId: input.lineage.contextId,
      parents: input.lineage.parents ?? [],
      supersedes: input.lineage.supersedes ?? [],
      supersededBy: input.lineage.supersededBy ?? []
    },
    input.id
  );
  validateObservationSemantics({
    id: input.id,
    status: input.status ?? "recorded",
    epistemicStatus: input.epistemicStatus,
    source: input.source,
    ...input.observedAt !== void 0 ? { observedAt: input.observedAt } : {},
    recordedAt: input.recordedAt,
    lineage: {
      recordId: input.lineage.recordId,
      operationId: input.lineage.operationId,
      contextId: input.lineage.contextId,
      parents: input.lineage.parents ?? [],
      supersedes: input.lineage.supersedes ?? [],
      supersededBy: input.lineage.supersededBy ?? []
    }
  });
}
function validateObservationSemantics(value) {
  if (value.source.kind === "model" && value.epistemicStatus !== "generated") {
    throw observationError(
      "MODEL_SOURCE_NOT_GENERATED",
      "Model-sourced material must retain generated epistemic status.",
      "observation.epistemicStatus"
    );
  }
  if (value.observedAt !== void 0 && Date.parse(
    value.observedAt
  ) > Date.parse(
    value.recordedAt
  )) {
    throw observationError(
      "OBSERVATION_TIME_AFTER_RECORDING",
      "Observation source time cannot follow its recording time.",
      "observation.observedAt"
    );
  }
  if (value.lineage.supersedes.includes(
    value.id
  ) || value.lineage.supersededBy.includes(
    value.id
  )) {
    throw observationError(
      "SELF_SUPERSESSION",
      "An observation cannot supersede itself.",
      "observation.lineage"
    );
  }
  assertNoOverlap2(
    value.lineage.supersedes,
    value.lineage.supersededBy,
    "An observation cannot both supersede and be superseded by the same record.",
    "observation.lineage"
  );
  if (value.status === "superseded" && value.lineage.supersededBy.length === 0) {
    throw observationError(
      "SUPERSEDED_WITHOUT_SUCCESSOR",
      "A superseded observation must identify at least one superseding observation.",
      "observation.lineage.supersededBy"
    );
  }
  if (value.status !== "superseded" && value.lineage.supersededBy.length > 0) {
    throw observationError(
      "SUCCESSOR_WITHOUT_SUPERSEDED_STATUS",
      "An observation with superseding records must retain superseded status.",
      "observation.status"
    );
  }
}
function validateSource(value) {
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_SOURCE",
      "Observation source must be an ordinary object.",
      "observation.source"
    );
  }
  if (!isObservationSourceKind(
    value.kind
  )) {
    throw observationError(
      "INVALID_OBSERVATION_SOURCE_KIND",
      "Observation source has an unsupported kind.",
      "observation.source.kind"
    );
  }
  validateRequiredString3(
    value.id,
    "observation.source.id"
  );
  if (value.reference !== void 0) {
    validateRequiredString3(
      value.reference,
      "observation.source.reference"
    );
  }
}
function validateObserver(value) {
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_OBSERVER",
      "Observation observer must be an ordinary object.",
      "observation.observer"
    );
  }
  validateRequiredString3(
    value.id,
    "observation.observer.id"
  );
  if (!isSaiObserverKind(
    value.kind
  )) {
    throw observationError(
      "INVALID_OBSERVATION_OBSERVER_KIND",
      "Observation observer has an unsupported kind.",
      "observation.observer.kind"
    );
  }
  validateRequiredString3(
    value.source,
    "observation.observer.source"
  );
  if (value.label !== void 0) {
    validateRequiredString3(
      value.label,
      "observation.observer.label"
    );
  }
}
function validateEvidenceScope2(value) {
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_EVIDENCE",
      "Observation evidence scope must be an ordinary object.",
      "observation.evidence"
    );
  }
  validateStringCollection(
    value.included,
    "observation.evidence.included"
  );
  validateStringCollection(
    value.excluded,
    "observation.evidence.excluded"
  );
  validateStringCollection(
    value.permittedDomains,
    "observation.evidence.permittedDomains"
  );
  if (typeof value.closed !== "boolean") {
    throw observationError(
      "INVALID_OBSERVATION_EVIDENCE",
      "Observation evidence closure must be boolean.",
      "observation.evidence.closed"
    );
  }
  assertNoOverlap2(
    value.included,
    value.excluded,
    "Evidence cannot be both included and excluded.",
    "observation.evidence"
  );
}
function validateLineage(value, observationId) {
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_LINEAGE",
      "Observation lineage must be an ordinary object.",
      "observation.lineage"
    );
  }
  validateRequiredString3(
    value.recordId,
    "observation.lineage.recordId"
  );
  validateRequiredString3(
    value.operationId,
    "observation.lineage.operationId"
  );
  validateRequiredString3(
    value.contextId,
    "observation.lineage.contextId"
  );
  if (!Array.isArray(
    value.parents
  )) {
    throw observationError(
      "INVALID_OBSERVATION_PARENTS",
      "Observation lineage parents must be an array.",
      "observation.lineage.parents"
    );
  }
  const parentIds = [];
  for (const parent of value.parents) {
    if (!isOrdinaryRecord(
      parent
    )) {
      throw observationError(
        "INVALID_OBSERVATION_PARENT",
        "Observation parent must be an ordinary object.",
        "observation.lineage.parents"
      );
    }
    validateRequiredString3(
      parent.id,
      "observation.lineage.parent.id"
    );
    if (!isObservationParentRelation(
      parent.relation
    )) {
      throw observationError(
        "INVALID_OBSERVATION_PARENT_RELATION",
        "Observation parent has an unsupported relationship.",
        "observation.lineage.parent.relation"
      );
    }
    if (parent.id === observationId) {
      throw observationError(
        "SELF_PARENT_OBSERVATION",
        "An observation cannot be its own parent.",
        "observation.lineage.parents"
      );
    }
    parentIds.push(
      parent.id
    );
  }
  assertUniqueStrings3(
    parentIds,
    "observation.lineage.parents"
  );
  validateStringCollection(
    value.supersedes,
    "observation.lineage.supersedes"
  );
  validateStringCollection(
    value.supersededBy,
    "observation.lineage.supersededBy"
  );
}
function validateMetadata(value, path = "observation.metadata", seen = /* @__PURE__ */ new WeakSet()) {
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata must be an ordinary object.",
      path
    );
  }
  validateMetadataValue(
    value,
    path,
    seen
  );
}
function validateMetadataValue(value, path, seen) {
  if (value === null || typeof value === "string" || typeof value === "boolean") {
    return;
  }
  if (typeof value === "number") {
    if (!Number.isFinite(
      value
    )) {
      throw observationError(
        "INVALID_OBSERVATION_METADATA",
        "Observation metadata numbers must be finite.",
        path
      );
    }
    return;
  }
  if (typeof value !== "object") {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata must be JSON-compatible.",
      path
    );
  }
  if (seen.has(
    value
  )) {
    throw observationError(
      "CYCLIC_OBSERVATION_METADATA",
      "Observation metadata cannot contain cycles.",
      path
    );
  }
  seen.add(
    value
  );
  if (Array.isArray(
    value
  )) {
    for (const [
      index,
      item
    ] of value.entries()) {
      validateMetadataValue(
        item,
        `${path}[${index}]`,
        seen
      );
    }
    seen.delete(
      value
    );
    return;
  }
  if (!isOrdinaryRecord(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_METADATA",
      "Observation metadata cannot contain host or provider objects.",
      path
    );
  }
  for (const [
    key,
    item
  ] of Object.entries(
    value
  )) {
    validateRequiredString3(
      key,
      `${path} key`
    );
    validateMetadataValue(
      item,
      `${path}.${key}`,
      seen
    );
  }
  seen.delete(
    value
  );
}
function cloneMetadata(value) {
  return cloneMetadataValue(
    value
  );
}
function cloneMetadataValue(value) {
  if (value === null || typeof value !== "object") {
    return value;
  }
  if (Array.isArray(
    value
  )) {
    return value.map(
      (item) => cloneMetadataValue(
        item
      )
    );
  }
  return Object.fromEntries(
    Object.entries(
      value
    ).map(
      ([
        key,
        item
      ]) => [
        key,
        cloneMetadataValue(
          item
        )
      ]
    )
  );
}
var ObservationRecordError = class extends Error {
  code;
  path;
  identifiers;
  cause;
  constructor(options) {
    super(
      options.message
    );
    this.name = "ObservationRecordError";
    this.code = options.code;
    if (options.path !== void 0) {
      this.path = options.path;
    }
    if (options.identifiers !== void 0) {
      this.identifiers = Object.freeze([
        ...options.identifiers
      ]);
    }
    if (options.cause !== void 0) {
      this.cause = options.cause;
    }
  }
};
function observationError(code, message, path, identifiers) {
  return new ObservationRecordError({
    code,
    message,
    ...path !== void 0 ? {
      path
    } : {},
    ...identifiers !== void 0 ? {
      identifiers: Object.freeze([
        ...identifiers
      ])
    } : {}
  });
}
function validateStringCollection(value, path) {
  if (!Array.isArray(
    value
  )) {
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
      `${path} must be an array.`,
      path
    );
  }
  for (const item of value) {
    validateRequiredString3(
      item,
      path
    );
  }
  assertUniqueStrings3(
    value,
    path
  );
}
function validateRequiredString3(value, path) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw observationError(
      "INVALID_OBSERVATION_VALUE",
      `${path} cannot be empty.`,
      path
    );
  }
}
function validateTimestamp3(value, path) {
  if (typeof value !== "string" || Number.isNaN(
    Date.parse(
      value
    )
  )) {
    throw observationError(
      "INVALID_OBSERVATION_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      path
    );
  }
}
function assertUniqueStrings3(values, path) {
  const duplicates = duplicateValues2(
    values
  );
  if (duplicates.length > 0) {
    throw observationError(
      "DUPLICATE_OBSERVATION_VALUE",
      `${path} contains duplicate values.`,
      path,
      duplicates
    );
  }
}
function assertNoOverlap2(first, second, message, path) {
  const secondSet = new Set(
    second
  );
  const overlap = [
    ...new Set(
      first.filter(
        (value) => secondSet.has(
          value
        )
      )
    )
  ];
  if (overlap.length > 0) {
    throw observationError(
      "OVERLAPPING_OBSERVATION_VALUES",
      message,
      path,
      overlap
    );
  }
}
function duplicateValues2(values) {
  const seen = /* @__PURE__ */ new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(
      value
    ) && !duplicates.includes(
      value
    )) {
      duplicates.push(
        value
      );
    }
    seen.add(
      value
    );
  }
  return duplicates;
}
function uniqueFrozenStrings(values) {
  return Object.freeze([
    ...values
  ]);
}
function isOrdinaryRecord(value) {
  if (value === null || typeof value !== "object" || Array.isArray(
    value
  )) {
    return false;
  }
  const prototype = Object.getPrototypeOf(
    value
  );
  return prototype === Object.prototype || prototype === null;
}
function freezeOrdinaryValue(value) {
  if (value === null || typeof value !== "object") {
    return value;
  }
  const prototype = Object.getPrototypeOf(
    value
  );
  if (prototype !== Object.prototype && prototype !== Array.prototype && prototype !== null) {
    return value;
  }
  for (const child of Object.values(
    value
  )) {
    freezeOrdinaryValue(
      child
    );
  }
  return Object.freeze(
    value
  );
}

// src/sai/operators/observe.ts
var OBSERVE_OPERATOR = "OBSERVE";
function createObserveOperator(options = {}) {
  const maximumMetadataDepth = options.maximumMetadataDepth ?? 32;
  validateMaximumMetadataDepth(
    maximumMetadataDepth
  );
  return createSaiOperator({
    name: OBSERVE_OPERATOR,
    async execute(request, runtime) {
      validateObserveRequest(
        request,
        maximumMetadataDepth
      );
      if (options.validateContent !== void 0) {
        await options.validateContent.validate(
          request.input.content,
          request
        );
      }
      const observationId = request.input.observationId ?? runtime.createId(
        "observation"
      );
      const lineageRecordId = request.input.lineageRecordId ?? runtime.createId(
        "lineage"
      );
      validateGeneratedIdentifier(
        observationId,
        "input.observationId",
        request
      );
      validateGeneratedIdentifier(
        lineageRecordId,
        "input.lineageRecordId",
        request
      );
      if (observationId === lineageRecordId) {
        throw observeError(
          "OBSERVATION_LINEAGE_ID_COLLISION",
          "Observation and lineage records must have distinct identifiers.",
          request,
          "input.lineageRecordId",
          [
            observationId
          ]
        );
      }
      const recordedAt = runtime.now();
      validateRuntimeTimestamp(
        recordedAt,
        request
      );
      const parentRecords = request.input.parentRecords ?? [];
      const consumedRecordIds = parentRecords.map(
        (parent) => parent.id
      );
      const evidenceIds = request.input.evidenceIds ?? [];
      for (const parent of parentRecords) {
        if (!canOperatorConsumeRecord(
          request,
          parent.id
        )) {
          throw observeError(
            "OBSERVE_PARENT_NOT_AVAILABLE",
            `OBSERVE parent ${parent.id} is outside the admitted evidence boundary.`,
            request,
            "input.parentRecords",
            [
              parent.id
            ]
          );
        }
      }
      for (const evidenceId of evidenceIds) {
        if (!canOperatorConsumeRecord(
          request,
          evidenceId
        )) {
          throw observeError(
            "OBSERVE_EVIDENCE_NOT_AVAILABLE",
            `OBSERVE evidence ${evidenceId} is outside the admitted evidence boundary.`,
            request,
            "input.evidenceIds",
            [
              evidenceId
            ]
          );
        }
      }
      const observation = createObservationRecord({
        id: observationId,
        epistemicStatus: request.input.epistemicStatus,
        source: request.input.source,
        observer: {
          id: request.context.observer.id,
          kind: request.context.observer.type,
          source: request.context.observer.source,
          ...request.context.observer.label !== void 0 ? {
            label: request.context.observer.label
          } : {}
        },
        content: request.input.content,
        evidence: {
          included: request.context.evidence.included,
          excluded: request.context.evidence.excluded,
          permittedDomains: request.context.evidence.permittedDomains,
          closed: request.context.evidence.closed
        },
        metadata: request.input.metadata ?? {},
        labels: mergeUniqueStrings(
          request.context.labels,
          request.input.labels ?? []
        ),
        ...request.input.observedAt !== void 0 ? {
          observedAt: request.input.observedAt
        } : {},
        recordedAt,
        lineage: {
          recordId: lineageRecordId,
          operationId: request.id,
          contextId: request.context.id,
          parents: parentRecords,
          supersedes: correctedObservationIds(
            parentRecords
          ),
          supersededBy: []
        }
      });
      const outputRecord = createOperatorOutputRecord({
        id: observation.id,
        type: observation.type,
        epistemicStatus: observation.epistemicStatus,
        content: observation,
        parentIds: parentRecords.map(
          (parent) => parent.id
        ),
        evidenceIds
      });
      return completeOperatorResult(
        request,
        runtime,
        {
          outcome: "recorded",
          output: Object.freeze({
            observation,
            persisted: false
          }),
          outputRecords: [
            outputRecord
          ],
          consumedRecordIds,
          unknowns: request.input.epistemicStatus === "unknown" ? [
            observation.id
          ] : [],
          conflicts: []
        }
      );
    }
  });
}
function validateObserveRequest(request, maximumMetadataDepth) {
  if (request.input === null || typeof request.input !== "object") {
    throw observeError(
      "INVALID_OBSERVE_INPUT",
      "OBSERVE input must be an object.",
      request,
      "input"
    );
  }
  if (!Object.prototype.hasOwnProperty.call(
    request.input,
    "content"
  )) {
    throw observeError(
      "OBSERVE_CONTENT_REQUIRED",
      "OBSERVE requires content.",
      request,
      "input.content"
    );
  }
  if (!isObservationSourceKind(
    request.input.source?.kind
  )) {
    throw observeError(
      "INVALID_OBSERVE_SOURCE",
      "OBSERVE source has an unsupported kind.",
      request,
      "input.source.kind"
    );
  }
  validateRequiredString4(
    request.input.source.id,
    "input.source.id",
    request
  );
  if (request.input.source.reference !== void 0) {
    validateRequiredString4(
      request.input.source.reference,
      "input.source.reference",
      request
    );
  }
  if (!isObservationEpistemicStatus(
    request.input.epistemicStatus
  )) {
    throw observeError(
      "INVALID_OBSERVE_EPISTEMIC_STATUS",
      "OBSERVE cannot admit inferred or unsupported epistemic status.",
      request,
      "input.epistemicStatus"
    );
  }
  if ((request.input.source.kind === "model" || request.context.observer.type === "model") && request.input.epistemicStatus !== "generated") {
    throw observeError(
      "MODEL_OBSERVATION_NOT_GENERATED",
      "Model-produced material must retain generated epistemic status.",
      request,
      "input.epistemicStatus"
    );
  }
  if (request.context.epistemicStatus !== "unknown" && request.context.epistemicStatus !== request.input.epistemicStatus) {
    throw observeError(
      "OBSERVE_CONTEXT_STATUS_MISMATCH",
      "OBSERVE input epistemic status must match the kernel context posture.",
      request,
      "input.epistemicStatus"
    );
  }
  if (request.input.observedAt !== void 0) {
    validateTimestamp4(
      request.input.observedAt,
      "input.observedAt",
      request
    );
  }
  if (request.input.observationId !== void 0) {
    validateRequiredString4(
      request.input.observationId,
      "input.observationId",
      request
    );
  }
  if (request.input.lineageRecordId !== void 0) {
    validateRequiredString4(
      request.input.lineageRecordId,
      "input.lineageRecordId",
      request
    );
  }
  validateStringCollection2(
    request.input.labels ?? [],
    "input.labels",
    request
  );
  validateStringCollection2(
    request.input.evidenceIds ?? [],
    "input.evidenceIds",
    request
  );
  validateParents(
    request.input.parentRecords ?? [],
    request
  );
  validateMetadataDepth(
    request.input.metadata ?? {},
    maximumMetadataDepth,
    request
  );
  assertNoOverlap3(
    (request.input.parentRecords ?? []).map(
      (parent) => parent.id
    ),
    request.context.evidence.excluded,
    "OBSERVE parent records cannot be excluded evidence.",
    request,
    "input.parentRecords"
  );
  assertNoOverlap3(
    request.input.evidenceIds ?? [],
    request.context.evidence.excluded,
    "OBSERVE output evidence cannot be excluded.",
    request,
    "input.evidenceIds"
  );
}
function validateParents(parents, request) {
  if (!Array.isArray(
    parents
  )) {
    throw observeError(
      "INVALID_OBSERVE_PARENTS",
      "OBSERVE parent records must be an array.",
      request,
      "input.parentRecords"
    );
  }
  const identifiers = [];
  for (const parent of parents) {
    if (parent === null || typeof parent !== "object") {
      throw observeError(
        "INVALID_OBSERVE_PARENT",
        "OBSERVE parent must be an object.",
        request,
        "input.parentRecords"
      );
    }
    validateRequiredString4(
      parent.id,
      "input.parentRecords.id",
      request
    );
    if (!isObservationParentRelation(
      parent.relation
    )) {
      throw observeError(
        "INVALID_OBSERVE_PARENT_RELATION",
        "OBSERVE parent has an unsupported relationship.",
        request,
        "input.parentRecords.relation",
        [
          parent.id
        ]
      );
    }
    identifiers.push(
      parent.id
    );
  }
  assertUniqueStrings4(
    identifiers,
    "input.parentRecords",
    request
  );
}
function correctedObservationIds(parents) {
  return Object.freeze(
    parents.filter(
      (parent) => parent.relation === "corrects"
    ).map(
      (parent) => parent.id
    )
  );
}
function validateMaximumMetadataDepth(value) {
  if (!Number.isSafeInteger(value) || value < 1) {
    throw new ObserveOperatorError({
      code: "INVALID_OBSERVE_VALUE",
      message: "maximumMetadataDepth must be a positive safe integer.",
      path: "options.maximumMetadataDepth"
    });
  }
}
function validateMetadataDepth(metadata, maximumDepth, request) {
  const visit = (value, depth) => {
    if (depth > maximumDepth) {
      throw observeError(
        "OBSERVE_METADATA_TOO_DEEP",
        `OBSERVE metadata exceeds the maximum depth of ${maximumDepth}.`,
        request,
        "input.metadata"
      );
    }
    if (value === null || typeof value !== "object") {
      return;
    }
    for (const child of Object.values(
      value
    )) {
      visit(
        child,
        depth + 1
      );
    }
  };
  visit(
    metadata,
    0
  );
}
var ObserveOperatorError = class extends Error {
  code;
  operator = OBSERVE_OPERATOR;
  requestId;
  contextId;
  path;
  identifiers;
  cause;
  constructor(options) {
    super(
      options.message
    );
    this.name = "ObserveOperatorError";
    this.code = options.code;
    if (options.requestId !== void 0) {
      this.requestId = options.requestId;
    }
    if (options.contextId !== void 0) {
      this.contextId = options.contextId;
    }
    if (options.path !== void 0) {
      this.path = options.path;
    }
    if (options.identifiers !== void 0) {
      this.identifiers = Object.freeze([
        ...options.identifiers
      ]);
    }
    if (options.cause !== void 0) {
      this.cause = options.cause;
    }
  }
};
function observeError(code, message, request, path, identifiers) {
  return new ObserveOperatorError({
    code,
    message,
    requestId: request.id,
    contextId: request.context.id,
    ...path !== void 0 ? {
      path
    } : {},
    ...identifiers !== void 0 ? {
      identifiers: Object.freeze([
        ...identifiers
      ])
    } : {}
  });
}
function validateGeneratedIdentifier(value, path, request) {
  validateRequiredString4(
    value,
    path,
    request
  );
}
function validateRuntimeTimestamp(value, request) {
  validateTimestamp4(
    value,
    "runtime.now()",
    request
  );
  if (Date.parse(
    value
  ) < Date.parse(
    request.requestedAt
  )) {
    throw observeError(
      "INVALID_OBSERVE_TIMESTAMP",
      "OBSERVE completion time cannot precede its request.",
      request,
      "runtime.now()"
    );
  }
}
function validateTimestamp4(value, path, request) {
  if (typeof value !== "string" || Number.isNaN(
    Date.parse(
      value
    )
  )) {
    throw observeError(
      "INVALID_OBSERVE_TIMESTAMP",
      `${path} is not a valid timestamp.`,
      request,
      path
    );
  }
}
function validateRequiredString4(value, path, request) {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw observeError(
      "INVALID_OBSERVE_VALUE",
      `${path} cannot be empty.`,
      request,
      path
    );
  }
}
function validateStringCollection2(values, path, request) {
  if (!Array.isArray(
    values
  )) {
    throw observeError(
      "INVALID_OBSERVE_VALUE",
      `${path} must be an array.`,
      request,
      path
    );
  }
  for (const value of values) {
    validateRequiredString4(
      value,
      path,
      request
    );
  }
  assertUniqueStrings4(
    values,
    path,
    request
  );
}
function assertUniqueStrings4(values, path, request) {
  const duplicates = duplicateValues3(
    values
  );
  if (duplicates.length > 0) {
    throw observeError(
      "DUPLICATE_OBSERVE_VALUE",
      `${path} contains duplicate values.`,
      request,
      path,
      duplicates
    );
  }
}
function assertNoOverlap3(first, second, message, request, path) {
  const secondSet = new Set(
    second
  );
  const overlap = [
    ...new Set(
      first.filter(
        (value) => secondSet.has(
          value
        )
      )
    )
  ];
  if (overlap.length > 0) {
    throw observeError(
      "OVERLAPPING_OBSERVE_VALUES",
      message,
      request,
      path,
      overlap
    );
  }
}
function mergeUniqueStrings(first, second) {
  return Object.freeze([
    .../* @__PURE__ */ new Set([
      ...first,
      ...second
    ])
  ]);
}
function duplicateValues3(values) {
  const seen = /* @__PURE__ */ new Set();
  const duplicates = [];
  for (const value of values) {
    if (seen.has(
      value
    ) && !duplicates.includes(
      value
    )) {
      duplicates.push(
        value
      );
    }
    seen.add(
      value
    );
  }
  return duplicates;
}

// src/sai/records/relation.ts
var RELATION_STATUSES = Object.freeze([
  "recorded",
  "historical",
  "superseded",
  "rejected"
]);
var RELATION_DIRECTIONS = Object.freeze([
  "directed",
  "symmetric"
]);
var RELATION_EPISTEMIC_STATES = Object.freeze([
  "declared",
  "inferred",
  "generated",
  "unknown"
]);
var RELATION_PARENT_RELATIONS = Object.freeze([
  "derived-from",
  "generated-from",
  "evaluated-from",
  "corrects",
  "references"
]);

// src/sai/operators/relate.ts
var RELATE_OPERATOR = "RELATE";

// src/sai/operators/align.ts
var ALIGN_OPERATOR = "ALIGN";
var ALIGNMENT_STATUSES = Object.freeze([
  "aligned",
  "misaligned",
  "inconclusive"
]);
var ALIGNMENT_CRITERION_STATUSES = Object.freeze([
  "satisfied",
  "violated",
  "unknown",
  "not-applicable"
]);

// src/sai/operators/differentiate.ts
var DIFFERENTIATE_OPERATOR = "DIFFERENTIATE";
var DIFFERENTIATION_STATUSES = Object.freeze([
  "differentiated",
  "indistinguishable",
  "inconclusive"
]);
var DIFFERENTIATION_RESULT_STATUSES = Object.freeze([
  "different",
  "similar",
  "overlapping",
  "conflicting",
  "indistinguishable",
  "unknown",
  "not-applicable"
]);

// src/sai/records/decision.ts
var DECISION_MODES = Object.freeze([
  "select",
  "reconcile",
  "branch",
  "defer",
  "reject",
  "recommend"
]);
var DECISION_STATUSES = Object.freeze([
  "proposed",
  "decided",
  "conditionally-decided",
  "deferred",
  "superseded",
  "revoked",
  "historical"
]);
var DECISION_EPISTEMIC_STATES = Object.freeze([
  "declared",
  "inferred",
  "generated",
  "unknown"
]);
var DECISION_CANDIDATE_DISPOSITIONS = Object.freeze([
  "selected",
  "recommended",
  "reconciled",
  "preserved",
  "branched",
  "rejected",
  "superseded",
  "deferred",
  "unresolved"
]);
var DECISION_REVIEW_STATUSES = Object.freeze([
  "not-required",
  "required",
  "pending",
  "completed",
  "rejected"
]);
var DECISION_REVIEW_OUTCOMES = Object.freeze([
  "approved",
  "rejected",
  "changes-requested",
  "recorded"
]);
var DECISION_ORIGIN_OPERATORS = Object.freeze([
  "DECIDE",
  "RESOLVE"
]);
var DECISION_PARENT_RELATIONS = Object.freeze([
  "derived-from",
  "evaluated-from",
  "resolved-from",
  "branches-from",
  "references"
]);

// src/sai/operators/resolve.ts
var RESOLVE_OPERATOR = "RESOLVE";

// src/sai/records/state.ts
var STATE_STATUSES = Object.freeze([
  "stable",
  "conditionally-stable",
  "historical",
  "superseded",
  "expired"
]);
var STATE_EPISTEMIC_STATES = Object.freeze([
  "declared",
  "inferred",
  "unknown"
]);
var STATE_ACCEPTANCE_BASES = Object.freeze([
  "evidence",
  "resolution",
  "review",
  "policy",
  "bounded-consensus"
]);
var STATE_ACCEPTANCE_STATUSES = Object.freeze([
  "satisfied",
  "waived"
]);
var STATE_PARENT_RELATIONS = Object.freeze([
  "stabilized-from",
  "derived-from",
  "branches-from",
  "references"
]);

// src/sai/operators/stabilize.ts
var STABILIZE_OPERATOR = "STABILIZE";
var STABILIZATION_CRITERION_STATUSES = Object.freeze([
  "satisfied",
  "waived",
  "unsatisfied",
  "unknown"
]);

// src/sai/records/operation.ts
var APPLICATION_OPERATION_NAMES = Object.freeze([
  "PROPOSE",
  "EVALUATE",
  "DECIDE"
]);
var OPERATION_CLASSES = Object.freeze([
  "read",
  "write",
  "evaluate",
  "transform",
  "propose"
]);
var OPERATION_STATUSES = Object.freeze([
  "requested",
  "authorized",
  "gated",
  "executing",
  "completed",
  "denied",
  "rejected",
  "failed",
  "canceled"
]);
var OPERATION_OUTCOMES = Object.freeze([
  "accepted",
  "recorded",
  "aligned",
  "misaligned",
  "differentiated",
  "resolved",
  "partially-resolved",
  "stabilized",
  "conditionally-stabilized",
  "recalled",
  "proposed",
  "evaluated",
  "inconclusive",
  "deferred",
  "branched",
  "rejected",
  "denied",
  "gated",
  "no-result",
  "failed"
]);
var OPERATION_ORIGINS = Object.freeze([
  "http",
  "queue",
  "scheduled",
  "mcp",
  "internal",
  "test"
]);
var OPERATION_AUTHORITY_STATUSES = Object.freeze([
  "not-checked",
  "verified",
  "denied",
  "revoked",
  "invalid-delegation"
]);
var OPERATION_RISK_STATUSES = Object.freeze([
  "not-classified",
  "classified",
  "allowed",
  "gated",
  "review-required",
  "escalated"
]);
var OPERATION_MODEL_ROLES = Object.freeze([
  "candidate-generation",
  "extraction",
  "summarization",
  "classification-assist",
  "evaluation-assist"
]);
var OPERATION_TOOL_STATUSES = Object.freeze([
  "requested",
  "authorized",
  "executed",
  "denied",
  "failed"
]);

// src/sai/records/branch.ts
var BRANCH_STATUSES = Object.freeze([
  "active",
  "preserved",
  "resolved",
  "merged",
  "superseded",
  "rejected",
  "historical"
]);
var BRANCH_REASONS = Object.freeze([
  "alternative",
  "conflict",
  "unknown",
  "regime-divergence",
  "decision",
  "resolution",
  "counterstate",
  "manual"
]);
var BRANCH_EPISTEMIC_STATES = Object.freeze([
  "declared",
  "inferred",
  "generated",
  "unknown"
]);
var BRANCH_MEMBER_ROLES = Object.freeze([
  "seed",
  "member",
  "candidate",
  "state",
  "decision",
  "evidence",
  "counterstate",
  "result"
]);
var BRANCH_PARENT_RELATIONS = Object.freeze([
  "branches-from",
  "derived-from",
  "generated-from",
  "resolved-from",
  "references"
]);

// src/sai/records/index.ts
var IMPLEMENTED_SAI_RECORD_TYPES = Object.freeze([
  "observation",
  "relation",
  "state",
  "decision",
  "operation",
  "branch"
]);

// src/sai/operators/recall.ts
var RECALL_OPERATOR = "RECALL";
var RECALL_MODES = Object.freeze([
  "exact",
  "filtered",
  "related",
  "historical",
  "latest",
  "search"
]);
var RECALL_DIRECTIONS = Object.freeze([
  "incoming",
  "outgoing",
  "both"
]);
var RECALL_COMPLETENESS_STATES = Object.freeze([
  "complete",
  "partial"
]);

// src/sai/operators/index.ts
var SAI_CANONICAL_OPERATOR_NAMES = Object.freeze([
  OBSERVE_OPERATOR,
  RELATE_OPERATOR,
  ALIGN_OPERATOR,
  DIFFERENTIATE_OPERATOR,
  RESOLVE_OPERATOR,
  STABILIZE_OPERATOR,
  RECALL_OPERATOR
]);

// examples/sai-observe-browser.ts
var sequence = 0;
var now = () => (/* @__PURE__ */ new Date()).toISOString();
var createId = (prefix) => {
  sequence += 1;
  return `${prefix}-educational-${sequence}`;
};
var observe = createObserveOperator();
var kernel = createKernel({
  operators: [
    toKernelOperator(observe)
  ],
  now,
  createId
});
function createEducationalRequest() {
  const timestamp = now();
  return {
    id: createId("request"),
    operator: "OBSERVE",
    context: {
      id: createId("context"),
      correlationId: createId("correlation"),
      observer: {
        id: "student-001",
        type: "human",
        source: "browser-educational-sandbox"
      },
      objective: {
        id: "learn-observation",
        description: "Record a declaration without asserting its truth.",
        scope: [
          "educational-observation"
        ],
        outOfScope: [
          "external-actions",
          "persistence"
        ]
      },
      regime: {
        id: "christmas-prototype",
        rtt: true,
        coherence: "declared",
        drift: "bounded",
        paradox: "structural",
        dimensions: {}
      },
      evidence: {
        included: [],
        excluded: [],
        permittedDomains: [],
        closed: true
      },
      epistemicStatus: "declared",
      labels: [
        "educational",
        "prototype"
      ],
      receivedAt: timestamp
    },
    // SYNTHETIC ADMISSION FIXTURE.
    // Never use for real authorization.
    admission: {
      authority: {
        status: "verified",
        subject: "student-001",
        verifier: "SYNTHETIC-EDUCATIONAL-FIXTURE",
        scopes: [
          "educational-observation"
        ],
        verifiedAt: timestamp
      },
      risk: {
        status: "allowed",
        declared: "C0",
        effective: "C0",
        reversible: true,
        surfaces: [
          "local-memory"
        ],
        classifier: "SYNTHETIC-EDUCATIONAL-FIXTURE",
        classifiedAt: timestamp
      }
    },
    input: {
      content: "The sky is blue.",
      source: {
        kind: "human",
        id: "student-001"
      },
      epistemicStatus: "declared"
    },
    inputRecords: [],
    requestedAt: timestamp
  };
}
async function runEducationalObserve() {
  const resultElement = document.getElementById("sai-result");
  const statusElement = document.getElementById("sai-status");
  if (!resultElement || !statusElement) {
    console.error(
      "SAI educational interface elements are missing."
    );
    return;
  }
  statusElement.textContent = "Running OBSERVE...";
  resultElement.textContent = "";
  try {
    const request = createEducationalRequest();
    const result = await kernel.execute(request);
    statusElement.textContent = `Status: ${result.status} | Outcome: ${result.outcome}`;
    resultElement.textContent = JSON.stringify(
      {
        operator: result.operator,
        status: result.status,
        outcome: result.outcome,
        observation: result.output.observation,
        persisted: result.output.persisted,
        unknowns: result.unknowns,
        conflicts: result.conflicts
      },
      null,
      2
    );
  } catch (error) {
    statusElement.textContent = "OBSERVE execution failed.";
    resultElement.textContent = error instanceof Error ? error.message : "An unknown execution error occurred.";
    console.error(
      "Educational OBSERVE error:",
      error
    );
  }
}
var runButton = document.getElementById("run-observe");
if (runButton instanceof HTMLButtonElement) {
  runButton.addEventListener(
    "click",
    () => {
      void runEducationalObserve();
    }
  );
} else {
  console.error(
    "SAI educational Run button is missing."
  );
}
console.info(
  "SAI Educational Prototype 0.1 initialized."
);
console.info(
  "Installed operators:",
  kernel.operators()
);
console.info(
  "Synthetic admission fixture: educational use only."
);
