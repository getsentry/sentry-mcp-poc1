export interface Env extends Record<string, unknown> {
	SENTRY_CLIENT_ID: string;
	SENTRY_CLIENT_SECRET: string;
	REDIRECT_URI?: string;
	KV?: KVNamespace;
}
