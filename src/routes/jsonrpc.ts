import { JSONRPCServer } from "json-rpc-2.0";
import { Hono } from "hono";
import type { Env } from "../types";
import { MCPRequestSchema } from "../schema";
import * as v from "valibot";

const server = new JSONRPCServer();

server.addMethod("echo", async ({ text }) => {
	return text;
	console.log(text);
});

export default new Hono<{ Bindings: Env }>()
	// https://spec.modelcontextprotocol.io/specification/2025-03-26/basic/transports/#streamable-http
	.post("/", async (c) => {
		const contentType = c.req.header("Content-Type");

		if (contentType === "text/event-stream") {
			// TODO: implement SSE and/or send this as a handleable error (content type)
			return c.json({ error: "SSE is not supported" }, 415);
		}

		if (contentType !== "application/json") {
			return c.json({ error: "Content-Type must be application/json" }, 415);
		}

		const rawJson = await c.req.json();
		const rawElements = Array.isArray(rawJson) ? rawJson : [rawJson];

		// i cant find a single mention of "newline" in the so-called "SPEC", so we're assuming...
		// TODO: technically this needs to handle MCPInputSchema (not just requests) per the spec
		const rpcRequest = rawElements.map((item: unknown) =>
			v.parse(MCPRequestSchema, item),
		);

		const responses = await server.receive(rpcRequest);
		return c.json(responses);
	});
