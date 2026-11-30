/**
 * NIMMS / SAI
 * Canonical lineage public boundary.
 *
 * This module is the internal public entry point for structural lineage.
 *
 * It exposes four deliberately separate concerns:
 *
 *   lineage
 *       Preserves attributable provenance and direct structural
 *       relationships.
 *
 *   transition-record
 *       Preserves explicit structural movement between lineage states.
 *
 *   branch-record
 *       Preserves attributable history surrounding canonical structural
 *       branches.
 *
 *   supersession
 *       Preserves explicit, scoped, non-destructive replacement
 *       relationships.
 *
 * This barrel does NOT:
 *
 *   - create new lineage semantics;
 *   - mutate records;
 *   - rewrite history;
 *   - infer causation from sequence;
 *   - infer truth from provenance;
 *   - select branches;
 *   - execute transitions;
 *   - apply supersession to repository objects;
 *   - verify authority;
 *   - persist lineage.
 *
 * Dependency direction:
 *
 *   vocabulary
 *       ↑
 *   records
 *       ↑
 *   lineage/lineage.ts
 *       ↑
 *   transition-record.ts
 *   branch-record.ts
 *   supersession.ts
 *       ↑
 *   lineage/index.ts
 *       ↑
 *   SAI composition
 *
 * Core invariants:
 *
 *   lineage      != truth
 *   source       != cause
 *   transition   != execution
 *   branch       != branch selection
 *   selected     != true
 *   superseded   != erased
 *   successor    != correctness
 *   attribution  != authority
 *   integrity    != semantic truth
 */


/**
 * LINEAGE
 *
 * Base provenance grammar shared by branch, transition, and
 * supersession lineage structures.
 */
export {
  LINEAGE_RECORD_TYPE,

  LINEAGE_RECORD_STATUSES,
  LINEAGE_RELATIONS,
  LINEAGE_REFERENCE_KINDS,
  LINEAGE_INTEGRITY_ALGORITHMS,

  createLineageRecord,

  assertLineageRecord,
  isLineageRecord,

  assertLineageReference,
  isLineageReference,

  isLineageRecordStatus,
  isLineageRelation,
  isLineageReferenceKind,
  isLineageIntegrityAlgorithm,

  getLineageReferencesByRelation,
  getLineageReferencesByKind,
  referencesLineageStructure,
  getDirectLineageAncestors,

  LineageRecordError,
} from "./lineage";

export type {
  LineageRecordId,
  LineageRecordStatus,

  LineageRelation,
  LineageReferenceKind,

  LineageIntegrityAlgorithm,
  LineageIntegrity,

  LineageReference,
  CreateLineageReferenceInput,

  LineageSubject,
  LineageOperation,
  LineageAttribution,

  LineageRecord,
  CreateLineageRecordInput,

  LineageRecordErrorCode,
  LineageRecordErrorOptions,
} from "./lineage";


/**
 * TRANSITION RECORD
 *
 * Preserves attributable structural movement without performing the
 * represented transition.
 */
export {
  TRANSITION_RECORD_TYPE,

  TRANSITION_RECORD_STATUSES,
  LINEAGE_TRANSITION_KINDS,
  TRANSITION_ENDPOINT_ROLES,
  TRANSITION_CHANGE_KINDS,

  createTransitionRecord,

  applyTransitionRecord,
  rejectTransitionRecord,
  deferTransitionRecord,
  cancelTransitionRecord,

  assertTransitionRecord,
  isTransitionRecord,

  isTransitionRecordStatus,
  isLineageTransitionKind,
  isTransitionEndpointRole,
  isTransitionChangeKind,

  getTransitionEndpointsByRole,
  isAppliedTransitionRecord,

  TransitionRecordError,
} from "./transition-record";

export type {
  TransitionRecordId,
  TransitionRecordStatus,

  LineageTransitionKind,
  TransitionEndpointRole,
  TransitionChangeKind,

  TransitionEndpoint,
  CreateTransitionEndpointInput,

  TransitionChange,
  CreateTransitionChangeInput,

  TransitionOperation,

  TransitionBranchMovement,
  CreateTransitionBranchMovementInput,

  TransitionRecord,
  CreateTransitionRecordInput,

  TransitionRecordErrorCode,
  TransitionRecordErrorOptions,
} from "./transition-record";


/**
 * BRANCH LINEAGE
 *
 * Preserves the attributable history surrounding a canonical structural
 * BranchRecord without replacing or duplicating canonical branch
 * semantics.
 *
 * Note:
 *
 *   createBranchRecord()
 *
 * is the established lineage-layer factory name. It returns a
 * LineageBranchRecord and remains distinct from the canonical
 * records/branch BranchRecord type.
 */
export {
  LINEAGE_BRANCH_RECORD_TYPE,

  LINEAGE_BRANCH_RECORD_STATUSES,
  BRANCH_RELATION_KINDS,
  BRANCH_LINEAGE_EVENT_KINDS,

  createBranchRecord,

  assertLineageBranchRecord,
  isLineageBranchRecord,

  isLineageBranchRecordStatus,
  isBranchRelationKind,
  isBranchLineageEventKind,

  getBranchRelations,
  getBranchLineageEvents,
  relatesToBranch,
  isOpenLineageBranch,

  LineageBranchRecordError,
} from "./branch-record";

export type {
  LineageBranchRecordId,
  LineageBranchRecordStatus,

  BranchRelationKind,
  BranchLineageEventKind,

  BranchRelation,
  CreateBranchRelationInput,

  BranchLineageEvent,
  CreateBranchLineageEventInput,

  LineageBranchRecord,
  CreateLineageBranchRecordInput,

  LineageBranchRecordErrorCode,
  LineageBranchRecordErrorOptions,
} from "./branch-record";


/**
 * SUPERSESSION
 *
 * Preserves explicit predecessor-successor relationships without
 * deleting historical structure or mutating referenced records.
 */
export {
  SUPERSESSION_TYPE,

  SUPERSESSION_STATUSES,
  SUPERSESSION_REASONS,
  SUPERSESSION_MODES,
  SUPERSESSION_SCOPE_KINDS,

  createSupersession,

  activateSupersession,
  revokeSupersession,
  projectSupersession,

  assertSupersession,
  isSupersession,

  isSupersessionStatus,
  isSupersessionReason,
  isSupersessionMode,
  isSupersessionScopeKind,

  supersedesStructure,
  succeedsStructure,
  isEffectiveSupersession,

  SupersessionError,
} from "./supersession";

export type {
  SupersessionId,
  SupersessionStatus,
  SupersessionReason,
  SupersessionMode,
  SupersessionScopeKind,

  SupersessionEndpoint,
  CreateSupersessionEndpointInput,

  SupersessionScope,
  CreateSupersessionScopeInput,

  SupersessionAuthority,
  CreateSupersessionAuthorityInput,

  Supersession,
  CreateSupersessionInput,

  SupersessionProjection,

  SupersessionErrorCode,
  SupersessionErrorOptions,
} from "./supersession";
