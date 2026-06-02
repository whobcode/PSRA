# Python Script Runner API (PSRA)

A secure REST API on Cloudflare Workers for executing Python scripts. The Worker handles
authentication, validation, and job dispatch; actual execution is delegated to a sandboxed
runner (Cloudflare Container, Python Worker, or external service) via `CONTAINER_RUN_URL`.

> **v1 scope:** the full authenticated API surface is implemented and production-ready.
> Plugging in an execution backend is the remaining step — until `CONTAINER_RUN_URL` is set,
> `/api/run` validates and accepts the job, then returns `501` (it has nowhere to run it).
> This separation keeps the untrusted code-execution sandbox out of the Worker isolate by design.

## Features
- Bearer-token auth on all `/api/*` routes (except health)
- Input validation: inline `source` or raw `url`, size limits, https-only, typed args
- Pluggable runner dispatch with a clear contract
- Built-in playground UI

## Run
```bash
npm install
cp .dev.vars.example .dev.vars   # set API_KEY (and CONTAINER_RUN_URL if you have a runner)
npm run dev
```

## Deploy
```bash
wrangler secret put API_KEY
wrangler secret put CONTAINER_RUN_URL   # optional, your runner endpoint
npm run deploy
```

## API
- `GET  /api/health` → `{ ok, runner }`
- `POST /api/run` (Bearer auth) → dispatches `{source|url, args?, stdin?, timeoutMs?}`

**Runner contract:** your backend receives `{source,url,args,stdin,timeoutMs}` and returns `{exitCode,stdout,stderr,durationMs}`.

## Stack
Cloudflare Workers · Hono · (pluggable Python execution backend)
