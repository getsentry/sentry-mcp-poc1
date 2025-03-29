import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import type { KVNamespace } from "@cloudflare/workers-types";
import * as v from "valibot"; // 1.31 kB
import { env } from "hono/adapter";
import { withSentry } from "@sentry/cloudflare";

// Add global type declarations
declare global {
	interface Crypto {
		randomUUID(): string;
	}
}

interface Env extends Record<string, unknown> {
	SENTRY_CLIENT_ID: string;
	SENTRY_CLIENT_SECRET: string;
	REDIRECT_URI?: string;
	KV?: KVNamespace;
}

const TokenResponseSchema = v.object({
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

// OAuth configuration
const SENTRY_AUTH_URL = "https://sentry.io/oauth/authorize/";
const SENTRY_TOKEN_URL = "https://sentry.io/oauth/token/";
const SCOPES = "org:read org:write";
const DEFAULT_REDIRECT_URI = "http://localhost:8787/auth/callback";

const app = new Hono<{ Bindings: Env }>();

app.get("/", (c) => {
	return c.html("<a href='/auth'>Auth</a>");
});

// Initiate OAuth flow
app.get("/auth", (c) => {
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
});

// Handle OAuth callback
app.get("/auth/callback", async (c) => {
	const { code, state } = c.req.query();

	if (!code || !state) {
		throw new HTTPException(400, { message: "Missing required parameters" });
	}

	// Verify state (you'll need to set up KV)
	// const storedState = await c.env.KV.get(`oauth_state:${state}`)
	// if (!storedState) {
	//   throw new HTTPException(400, { message: 'Invalid state parameter' })
	// }

	const { SENTRY_CLIENT_ID, SENTRY_CLIENT_SECRET, REDIRECT_URI } = env<Env>(c);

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

export default withSentry(
	(env) => ({
		dsn: env.SENTRY_DSN,
		tracesSampleRate: 0.1,
		spotlight: env.NODE_ENV !== "production",
	}),
	app,
);
