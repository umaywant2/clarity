/**
 * NIMMS / MCP
 * Public Model Context Protocol boundary.
 *
 * The MCP subsystem exposes:
 *
 *   - a transport-neutral MCP server;
 *   - a Web-standard transport bridge;
 *   - canonical tool-to-MCP mapping;
 *   - canonical observation-to-MCP mapping.
 *
 * MCP remains an interoperability boundary around the canonical NIMMS
 * architecture. Protocol representations do not replace the underlying
 * tool, observation, reasoning, persistence, authorization, or
 * provenance contracts.
 *
 * Core invariants:
 *
 *   MCP server             != transport
 *   MCP bridge             != authorization boundary
 *   protocol request       != authorized action
 *   tool descriptor        != executable tool
 *   tool listed            != tool permitted
 *   tool call requested    != tool call executed
 *   tool call executed     != effect confirmed
 *   observation mapped     != observation verified
 *   MCP resource           != canonical repository
 *   annotation             != security policy
 *   successful result      != output true
 *
 * This barrel introduces no protocol, transport, authorization,
 * execution, persistence, or mapping semantics of its own.
 */


/**
 * SERVER
 *
 * Transport-neutral MCP/JSON-RPC server boundary providing protocol
 * initialization, capability advertisement, tool listing, and canonical
 * tool-request handling.
 */
export * from "./server";


/**
 * BRIDGE
 *
 * Web-standard Request/Response bridge providing HTTP transport concerns
 * such as routing, CORS, bounded JSON bodies, health inspection,
 * cancellation propagation, and request-context resolution.
 */
export * from "./bridge";


/**
 * TOOL MAPPER
 *
 * Representation boundary between canonical tool definitions,
 * registrations, request results, and MCP-compatible tool descriptors
 * and call results.
 */
export * from "./tool-mapper";


/**
 * OBSERVATION MAPPER
 *
 * Representation boundary between canonical observations and portable
 * MCP resource descriptors, resource contents, and embedded resources.
 */
export * from "./observation-mapper";
