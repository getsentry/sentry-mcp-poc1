import * as v from "valibot"; // 1.31 kB

export const TokenResponseSchema = v.object({
	access_token: v.string(),
	refresh_token: v.string(),
	token_type: v.string(), // should be "bearer"
	expires_in: v.number(),
	expires_at: v.string(),
	user: v.object({
		email: v.string(),
		id: v.string(),
		name: v.string(),
	}),
	scope: v.string(),
});

// https://spec.modelcontextprotocol.io/specification/2025-03-26/basic/
export const MCPIDSchema = v.union([v.string(), v.number(), v.null()]);

export const MCPRequestSchema = v.object({
	jsonrpc: v.literal("2.0"),
	id: MCPIDSchema,
	method: v.string(),
	params: v.optional(v.record(v.string(), v.unknown())),
});

export const MCPErrorSchema = v.object({
	code: v.number(),
	message: v.string(),
	data: v.optional(v.unknown()),
});

export const MCPSuccessResponseSchema = v.object({
	jsonrpc: v.literal("2.0"),
	id: MCPIDSchema,
	result: v.record(v.string(), v.unknown()),
});

export const MCPErrorResponseSchema = v.object({
	jsonrpc: v.literal("2.0"),
	id: MCPIDSchema,
	error: MCPErrorSchema,
});

export const MCPResponseSchema = v.union([
	MCPSuccessResponseSchema,
	MCPErrorResponseSchema,
]);

export const MCPNotificationSchema = v.object({
	jsonrpc: v.literal("2.0"),
	method: v.string(),
	params: v.record(v.string(), v.unknown()),
});

export const MCPInputSchema = v.union([
	MCPRequestSchema,
	MCPNotificationSchema,
	MCPResponseSchema,
]);
