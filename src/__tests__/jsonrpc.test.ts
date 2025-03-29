import { describe, it, expect } from "vitest";
import { app } from "../";

describe("JSON-RPC Endpoint", () => {
	it("should handle a valid JSON-RPC request", async () => {
		const request = new Request("http://localhost/json-rpc", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify({
				jsonrpc: "2.0",
				method: "echo",
				params: { text: "Hello, world!" },
				id: 1,
			}),
		});

		const response = await app.request(request);
		expect(response.status).toBe(200);

		const result = await response.json();
		expect(result).toEqual({
			jsonrpc: "2.0",
			result: "Hello, world!",
			id: 1,
		});
	});

	it("should handle multiple JSON-RPC requests in a single call", async () => {
		const request = new Request("http://localhost/json-rpc", {
			method: "POST",
			headers: {
				"Content-Type": "application/json",
			},
			body: JSON.stringify([
				{
					jsonrpc: "2.0",
					method: "echo",
					params: { text: "Hello, world!" },
					id: 1,
				},
				{
					jsonrpc: "2.0",
					method: "echo",
					params: { text: "Hello, world!" },
					id: 2,
				},
			]),
		});

		const response = await app.fetch(request);
		expect(response.status).toBe(200);

		const result = await response.json();
		expect(result).toEqual([
			{
				jsonrpc: "2.0",
				result: "Hello, world!",
				id: 1,
			},
			{
				jsonrpc: "2.0",
				result: "Hello, world!",
				id: 2,
			},
		]);
	});
});
