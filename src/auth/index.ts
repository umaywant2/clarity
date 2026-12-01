/**
 * NIMMS / Auth
 * Public authentication and authorization boundary.
 *
 * The auth subsystem exposes:
 *
 *   - explicit principal registration;
 *   - provider-neutral token issuance and verification;
 *   - canonical scope normalization and evaluation;
 *   - canonical claim provenance and evaluation;
 *   - deny-by-default authorization policy evaluation.
 *
 * These layers remain intentionally distinct. Identity registration,
 * token verification, claim verification, scope matching, and
 * authorization are related operations but do not establish one another
 * implicitly.
 *
 * Core invariants:
 *
 *   registered             != authenticated
 *   identified             != authenticated
 *   token decoded          != token verified
 *   token verified         != principal registered
 *   signature valid        != claims true
 *   claim present          != claim verified
 *   claim verified         != claim true
 *   scope present          != permission granted
 *   scope matched          != action authorized
 *   role declared          != role verified
 *   authorized             != confirmed
 *   authorized             != safe
 *   policy matched         != action executed
 *   missing policy         == deny
 *
 * This barrel introduces no authentication, verification, registration,
 * claim, scope, authorization, confirmation, or execution semantics of
 * its own.
 */


/**
 * AUTHORIZATION
 *
 * Deny-by-default policy evaluation over an explicitly identified
 * principal, requested action, resource, and contextual evidence.
 */
export * from "./authorize";


/**
 * REGISTRATION
 *
 * Explicit principal-registration lifecycle, immutable registration
 * records, declared roles and claims, enabled/disabled state, and
 * projection into the authorization-principal contract.
 */
export * from "./register";


/**
 * TOKEN
 *
 * Provider-neutral token claims, issuance and verification boundaries,
 * temporal validation, issuer and audience constraints, optional
 * revocation checks, and immutable verification artifacts.
 */
export * from "./token";


/**
 * SCOPES
 *
 * Scope syntax, normalization, exact/hierarchical/wildcard matching,
 * explicit deny scopes, and structural scope-requirement evaluation.
 */
export * from "./scopes";


/**
 * CLAIMS
 *
 * Claim provenance, verified/unverified claim sets, canonical claim
 * paths, structural claim conditions, and claim-requirement evaluation.
 */
export * from "./claims";
