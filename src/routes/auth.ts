import { Hono } from "hono";
import type { Env } from "../types";
import { env } from "hono/adapter";
import { HTTPException } from "hono/http-exception";
import { TokenResponseSchema } from "../schema";
import * as v from "valibot";
const SENTRY_AUTH_URL = "https://sentry.io/oauth/authorize/";
const SENTRY_TOKEN_URL = "https://sentry.io/oauth/token/";
const SCOPES = "org:read org:write";
const DEFAULT_REDIRECT_URI = "http://localhost:8787/auth/callback";

export default new Hono<{ Bindings: Env }>()
	// Initiate OAuth flow
	.get("/", (c) => {
		const { SENTRY_CLIENT_ID, REDIRECT_URI } = env<Env>(c);

		const clientId = SENTRY_CLIENT_ID;
		const redirectUri = REDIRECT_URI || DEFAULT_REDIRECT_URI;

		if (!clientId) {
			throw new HTTPException(500, {
				message: "SENTRY_CLIENT_ID not configured",
			});
		}

		const state = crypto.randomUUID();
		const params = new URLSearchParams({
			client_id: clientId,
			redirect_uri: redirectUri,
			response_type: "code",
			state,
			scope: SCOPES, // Adjust scopes as needed
		});

		// Store state in KV for verification (you'll need to set up KV)
		// await c.env.KV.put(`oauth_state:${state}`, 'pending', { expirationTtl: 3600 })

		return c.redirect(`${SENTRY_AUTH_URL}?${params.toString()}`);
	})

	// Handle OAuth callback
	.get("/callback", async (c) => {
		const { code, state } = c.req.query();

		if (!code || !state) {
			throw new HTTPException(400, { message: "Missing required parameters" });
		}

		// Verify state (you'll need to set up KV)
		// const storedState = await c.env.KV.get(`oauth_state:${state}`)
		// if (!storedState) {
		//   throw new HTTPException(400, { message: 'Invalid state parameter' })
		// }

		const { SENTRY_CLIENT_ID, SENTRY_CLIENT_SECRET, REDIRECT_URI } =
			env<Env>(c);

		const clientId = SENTRY_CLIENT_ID;
		const clientSecret = SENTRY_CLIENT_SECRET;
		const redirectUri = REDIRECT_URI || DEFAULT_REDIRECT_URI;

		if (!clientId || !clientSecret) {
			throw new HTTPException(500, {
				message: "OAuth credentials not configured",
			});
		}

		const tokenResponse = await fetch(SENTRY_TOKEN_URL, {
			method: "POST",
			headers: {
				"Content-Type": "application/x-www-form-urlencoded",
			},
			body: new URLSearchParams({
				grant_type: "authorization_code",
				code,
				// TODO: sentry doesnt support this yet
				token_access_type: "offline",
				redirect_uri: redirectUri,
				client_id: clientId,
				client_secret: clientSecret,
			}),
		});

		if (!tokenResponse.ok) {
			throw new HTTPException(400, {
				message: "Failed to exchange code for token",
			});
		}

		const tokenData = await tokenResponse.json();

		const output = v.parse(TokenResponseSchema, tokenData);

		return c.html(`
			<h1>Success</h1>
			<pre>SENTRY_AUTH_TOKEN=${output.access_token}</pre>
		`);
	});
