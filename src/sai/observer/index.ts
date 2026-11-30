/**
 * NIMMS / SAI
 * Observer boundary public entry point.
 *
 * The observer layer defines the structural position from which
 * material enters or challenges SAI.
 *
 * It provides:
 *
 *   - attributable observer context;
 *   - explicit evidence boundaries;
 *   - preserved counterstates;
 *   - validation and runtime guards;
 *   - immutable derivation helpers;
 *   - narrow projections into kernel context.
 *
 * It does NOT:
 *
 *   - authenticate observers;
 *   - grant authority;
 *   - establish trust;
 *   - establish truth;
 *   - classify consequence;
 *   - authorize tools;
 *   - authorize models;
 *   - execute operators;
 *   - persist canonical records;
 *   - resolve counterstates automatically;
 *   - turn evidence availability into relevance.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   observer/*
 *       ↑
 *   observer/index.ts
 *       ↑
 *   operators / application adapters
 *
 * Core invariants:
 *
 *   observer       != authority
 *   observer kind  != trust level
 *   evidence scope != authority scope
 *   included       != true
 *   excluded       != false
 *   counterstate   != negation
 *   contradiction  != falsification
 *   generated      != observed
 */


/**
 * Observer context
 *
 * Defines who or what contributed material, the structural frame from
 * which it was presented, and its epistemic posture.
 */
export {
  OBSERVER_CONTEXT_TYPE,
  OBSERVER_FRAMES,

  createObserverContext,
  createChildObserverContext,

  assertObserverContext,
  isObserverContext,
  isObserverFrame,

  toKernelObserver,

  ObserverContextError,
} from "./observer-context";

export type {
  ObserverContext,
  CreateObserverContextInput,

  ObserverIdentity,
  ObserverKind,
  ObserverSubject,
  ObserverFrame,
  ObserverTemporalContext,

  ObserverMetadata,
  ObserverMetadataValue,

  ObserverContextErrorCode,
  ObserverContextErrorOptions,
} from "./observer-context";


/**
 * Evidence scope
 *
 * Defines what attributable material may be considered at an observer
 * or operator boundary.
 *
 * Evidence scope is not authority.
 */
export {
  EVIDENCE_SCOPE_TYPE,

  createEvidenceScope,
  createChildEvidenceScope,

  assertEvidenceScope,
  isEvidenceScope,
  isEvidenceReference,
  isEvidenceDomain,

  includesEvidence,
  excludesEvidence,
  permitsEvidenceDomain,
  canConsiderEvidence,

  toKernelEvidenceScope,

  EvidenceScopeError,
} from "./evidence-scope";

export type {
  EvidenceScope,
  CreateEvidenceScopeInput,

  EvidenceDomain,
  EvidenceReference,

  EvidenceScopeErrorCode,
  EvidenceScopeErrorOptions,
} from "./evidence-scope";


/**
 * Counterstate
 *
 * Preserves attributable alternatives, challenges, contradictions,
 * counterexamples, falsifiers, boundary alternatives, and null states
 * without forcing premature convergence.
 */
export {
  COUNTERSTATE_TYPE,
  COUNTERSTATE_STATUSES,
  COUNTERSTATE_KINDS,
  COUNTERSTATE_EPISTEMIC_STATES,
  COUNTERSTATE_RESOLUTION_OUTCOMES,

  createCounterstate,

  assertCounterstate,
  isCounterstate,

  isCounterstateStatus,
  isCounterstateKind,
  isCounterstateEpistemicStatus,
  isCounterstateResolutionOutcome,

  isOpenCounterstate,
  isContradictoryCounterstate,

  resolveCounterstate,
  supersedeCounterstate,

  CounterstateError,
} from "./counterstate";

export type {
  Counterstate,
  CreateCounterstateInput,

  CounterstateStatus,
  CounterstateKind,
  CounterstateEpistemicStatus,

  CounterstateTarget,

  CounterstateEvidence,
  CreateCounterstateEvidenceInput,

  CounterstateResolution,
  CounterstateResolutionOutcome,

  CounterstateAttribution,

  CounterstateErrorCode,
  CounterstateErrorOptions,
} from "./counterstate";


/**
 * Structural observer-boundary union.
 *
 * These structures share an architectural layer, but they intentionally
 * do not share one semantic role:
 *
 *   ObserverContext
 *       describes observational position.
 *
 *   EvidenceScope
 *       describes the boundary of allowable consideration.
 *
 *   Counterstate
 *       preserves an attributable alternative or challenge.
 *
 * None is a canonical SaiRecord.
 */
import type {
  ObserverContext,
} from "./observer-context";

import {
  isObserverContext,
} from "./observer-context";


import type {
  EvidenceScope,
} from "./evidence-scope";

import {
  isEvidenceScope,
} from "./evidence-scope";


import type {
  Counterstate,
} from "./counterstate";

import {
  isCounterstate,
} from "./counterstate";


/**
 * Structural context types implemented by the observer layer.
 */
export type SaiObserverStructure =
  | ObserverContext
  | EvidenceScope
  | Counterstate;


/**
 * Observer-layer discriminator.
 */
export type SaiObserverStructureType =
  SaiObserverStructure["type"];


/**
 * Implemented observer-layer discriminators.
 */
export const SAI_OBSERVER_STRUCTURE_TYPES =
  Object.freeze([
    "observer-context",
    "evidence-scope",
    "counterstate",
  ] as const satisfies
    readonly SaiObserverStructureType[]);


/**
 * Non-throwing guard for any observer-layer structure.
 *
 * Detailed validation remains owned by the corresponding module.
 */
export function isSaiObserverStructure(
  value:
    unknown,
): value is SaiObserverStructure {
  if (
    value === null
    || typeof value !== "object"
  ) {
    return false;
  }

  const type =
    (
      value as {
        readonly type?:
          unknown;
      }
    ).type;

  switch (type) {
    case "observer-context":
      return isObserverContext(
        value,
      );

    case "evidence-scope":
      return isEvidenceScope(
        value,
      );

    case "counterstate":
      return isCounterstate(
        value,
      );

    default:
      return false;
  }
}


/**
 * Narrow an observer-layer structure by discriminator.
 *
 * The value is fully validated before the type comparison succeeds.
 */
export function isSaiObserverStructureType<
  TType extends
    SaiObserverStructureType,
>(
  value:
    unknown,

  type:
    TType,
): value is Extract<
  SaiObserverStructure,
  {
    readonly type:
      TType;
  }
> {
  return (
    isSaiObserverStructure(
      value,
    )
    && value.type === type
  );
}


/**
 * Type-level narrowing helper for observer structures.
 */
export type SaiObserverStructureOfType<
  TType extends
    SaiObserverStructureType,
> =
  Extract<
    SaiObserverStructure,
    {
      readonly type:
        TType;
    }
  >;
