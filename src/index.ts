import { Hono } from "hono";
import { withSentry } from "@sentry/cloudflare";
import type { Env } from "./types";
import jsonrpc from "./routes/jsonrpc";
import auth from "./routes/auth";

const app = new Hono<{ Bindings: Env }>();

app.get("/", (c) => {
	return c.html("<a href='/auth'>Auth</a>");
});

app.route("/auth", auth);
app.route("/json-rpc", jsonrpc);

export { app };

export default withSentry(
	(env = {}) => ({
		dsn: env.SENTRY_DSN,
		tracesSampleRate: 0.1,
		spotlight: env.NODE_ENV !== "production",
	}),
	app,
);
