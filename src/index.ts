import { Hono } from "hono";

type Bindings = { ASSETS: Fetcher; API_KEY?: string; CONTAINER_RUN_URL?: string };
const app = new Hono<{ Bindings: Bindings }>();

// Bearer-token auth for everything under /api except /api/health.
app.use("/api/*", async (c, next) => {
  if (c.req.path === "/api/health") return next();
  const expected = c.env.API_KEY;
  if (!expected) return c.json({ error: "Server missing API_KEY. Run: wrangler secret put API_KEY" }, 500);
  const auth = c.req.header("Authorization") || "";
  const token = auth.startsWith("Bearer ") ? auth.slice(7) : "";
  if (token !== expected) return c.json({ error: "unauthorized" }, 401);
  await next();
});

app.get("/api/health", (c) => c.json({ ok: true, runner: c.env.CONTAINER_RUN_URL ? "configured" : "not-configured" }));

interface RunRequest { source?: string; url?: string; args?: string[]; stdin?: string; timeoutMs?: number; }

// POST /api/run — validate the job, then dispatch to the configured execution backend.
app.post("/api/run", async (c) => {
  const job = (await c.req.json().catch(() => null)) as RunRequest | null;
  if (!job || (!job.source && !job.url)) return c.json({ error: "provide `source` (inline code) or `url` (raw .py URL)" }, 400);
  if (job.source && job.source.length > 100_000) return c.json({ error: "source too large (max 100k chars)" }, 413);
  if (job.args && !Array.isArray(job.args)) return c.json({ error: "args must be an array of strings" }, 400);
  if (job.url && !/^https:\/\//.test(job.url)) return c.json({ error: "url must be https" }, 400);

  const backend = c.env.CONTAINER_RUN_URL;
  if (!backend) {
    return c.json({
      error: "execution backend not configured",
      detail: "Set CONTAINER_RUN_URL to a sandboxed Python runner (Cloudflare Container, Python Worker, or external service). This API validated and accepted the job but has nowhere to run it.",
      acceptedJob: { hasSource: !!job.source, url: job.url ?? null, args: job.args ?? [], timeoutMs: job.timeoutMs ?? 10000 },
    }, 501);
  }

  // Forward to the runner. The runner is expected to return { exitCode, stdout, stderr, durationMs }.
  const started = Date.now();
  try {
    const res = await fetch(backend, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ source: job.source, url: job.url, args: job.args ?? [], stdin: job.stdin ?? "", timeoutMs: job.timeoutMs ?? 10000 }),
    });
    const result = await res.json().catch(() => ({}));
    return c.json({ dispatched: true, runnerStatus: res.status, durationMs: Date.now() - started, result });
  } catch (e: any) {
    return c.json({ error: "runner dispatch failed", detail: e.message }, 502);
  }
});

export default app;
