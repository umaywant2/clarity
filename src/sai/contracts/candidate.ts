/**
 * NIMMS / SAI
 * Canonical Candidate Contract.
 *
 * A candidate is a structural entity available
 * for evaluation or consideration.
 *
 * Candidate existence does not imply:
 * - acceptance;
 * - truth;
 * - authorization;
 * - execution permission.
 *
 * Proposed reconstruction.
 * Not recovered historical canon.
 */

import type {
  SaiEpistemicState,
  SaiRecordType,
} from "../vocabulary";

/**
 * Canonical candidate identity.
 */
export type CandidateId = string;

/**
 * Candidate lifecycle vocabulary.
 *
 * Distinct from epistemic state,
 * decision disposition, and authority.
 */
export const CANDIDATE_STATUSES =
  Object.freeze([
    "proposed",
    "active",
    "preserved",
    "superseded",
    "rejected",
    "historical",
  ] as const);

export type CandidateStatus =
  typeof CANDIDATE_STATUSES[number];

/**
 * Canonical structural candidate.
 *
 * Content remains outside this reference
 * contract and is accessed through declared
 * structural record boundaries.
 */
export interface Candidate {
  readonly id:
    CandidateId;

  readonly type?:
    SaiRecordType;

  readonly status:
    CandidateStatus;

  readonly epistemicStatus:
    SaiEpistemicState;

  readonly branchId?:
    string;

  readonly sourceOperationId?:
    string;

  readonly evidenceIds:
    readonly string[];

  readonly unknowns:
    readonly string[];

  readonly conflicts:
    readonly string[];
}