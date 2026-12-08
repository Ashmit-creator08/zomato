# Deployment Plan — Restaurant Recommender (Release 1.0)

## Purpose

Ship version **1.0.0** as two services:

- **Backend on Railway** — FastAPI, the cleaned restaurant dataset, and Groq.
- **Frontend on Vercel** — the BiteRank static UI (`frontend/`).

The browser talks to Railway directly. Vercel does not proxy recommendation requests. Those calls wait on Groq (often 2–8 seconds, timeout 20 seconds), which is longer than a safe Vercel proxy window.

Streamlit is not part of this release. Docker Compose stays a local check only.

Related docs: [README deployment section](../README.md#deployment), [architecture](./architecture.md), [implementation plan Phase 5](./implementation-plan.md#phase-5--deployment-release-10).

---

## Topology

```
Browser
   │
   ├── https://<app>.vercel.app          static BiteRank (HTML, CSS, JS)
   │         │
   │         │  HTTPS  (CORS, API base URL)
   │         ▼
   └── https://<api>.up.railway.app      FastAPI
                 │  GROQ_API_KEY
                 │  restaurants.parquet (baked into the image)
                 └──► https://api.groq.com
```

| Piece | Host | What runs |
|---|---|---|
| BiteRank UI | Vercel | `frontend/index.html`, `frontend/css`, `frontend/js`. No server, no secrets. |
| API | Railway | Docker image, role `api`. One replica. |
| LLM | Groq | `openai/gpt-oss-120b`, prompt `v2_stricter_json` |
| Data | Inside the Railway image | 12,494 Bangalore restaurants |

Login and signup in BiteRank stay in the browser (`localStorage`). Railway has no user store.

---

## Why the UI cannot be copied to Vercel as it is

Today the UI and the API share one origin. Three things break if the files are uploaded unchanged:

| Current behavior | On a split deploy |
|---|---|
| `fetch("/api/v1/...")` and `fetch("/health")` in `frontend/js/app.js` | Those paths hit Vercel and 404. The UI must call the Railway URL. |
| `index.html` loads `/static/css/app.css` and `/static/js/app.js` | FastAPI mounts `frontend/` at `/static`. On Vercel the files live at `/css` and `/js`. |
| `CORS_ALLOW_ORIGINS` is empty, so CORS is off | The browser blocks a page on `*.vercel.app` from calling `*.up.railway.app`. |

Do the code changes below before the first production deploy. Local `uvicorn` on port 8000 keeps working when the API base is empty (same origin).

### 1. API base URL

Add `frontend/js/config.js`:

```js
window.BITERANK_API_BASE = "";
```

Load it before `app.js` in `frontend/index.html`:

```html
<script src="/static/js/config.js"></script>
<script src="/static/js/app.js"></script>
```

In `api()` inside `frontend/js/app.js`, prefix every request:

```js
const API_BASE = String(window.BITERANK_API_BASE || "").replace(/\/$/, "");

async function api(path, options = {}) {
  const response = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
  });
  // rest unchanged
}
```

Empty `BITERANK_API_BASE` means same-origin, which is the local FastAPI demo. Vercel’s build overwrites `config.js` with the Railway URL (step under [Frontend — Vercel](#frontend--vercel)).

### 2. Static paths on Vercel

Add `frontend/vercel.json` so the existing `/static/...` URLs resolve to files in `frontend/`:

```json
{
  "rewrites": [
    { "source": "/static/(.*)", "destination": "/$1" }
  ]
}
```

Do not rewrite `/api` or `/health` to Railway.

### 3. CORS on the API

No code change. Set `CORS_ALLOW_ORIGINS` on Railway to the Vercel origin. The app already allows `GET` and `POST` plus `Content-Type`, `Authorization`, and `X-Request-ID`.

Release 1.0 allows the **production** Vercel origin only. Preview URLs (`*-git-*.vercel.app`) differ per branch and are not in that list, so preview deployments cannot call the API until their origin is added.

---

## Order of work

Railway must exist before Vercel is pointed at it. The Vercel URL must exist before Railway will accept the browser.

1. Land the frontend changes above and confirm CI is green.
2. Create the Railway service and deploy the API. Copy the public URL `https://<service>.up.railway.app`.
3. Create the Vercel project. Copy the production URL `https://<project>.vercel.app` (it exists once the project is created, even before the UI works).
4. Set Railway `CORS_ALLOW_ORIGINS` to that Vercel URL and redeploy the API if Railway does not pick up env changes without one.
5. Set Vercel `API_BASE` to the Railway URL and deploy the frontend.
6. Run the [go-live checks](#go-live-checks).

---

## Backend — Railway

### Service settings

| Setting | Value |
|---|---|
| Source | This repo |
| Builder | Dockerfile (`Dockerfile` at the repo root). Do not use Nixpacks. |
| Start command | Empty, so the image entrypoint runs `api`. If Railway requires a command, set `api`. |
| Replicas | **1** |
| Health check path | `/health` |
| Health check timeout | 30 seconds. The Parquet is in the image, so a healthy boot is a few seconds. |
| Public networking | On. This creates `https://<service>.up.railway.app`. |

Railway sets `PORT`. The entrypoint already binds `0.0.0.0:$PORT`. Do not pin `PORT` yourself.

The image listens with `--proxy-headers`. Railway’s edge is not the real client, so trust forwarded headers or every visitor shares one rate-limit bucket:

`FORWARDED_ALLOW_IPS=*`

### Dataset

`data/processed/*.parquet` is gitignored, so Railway’s clone does not contain it. The Dockerfile default `INGEST_AT_BUILD=1` downloads the Hugging Face dataset and bakes the Parquet during the image build (about 2–3 minutes, plus `pip install`). The build needs outbound HTTPS to Hugging Face.

If that `RUN` step fails, set the Docker build arg `INGEST_AT_BUILD=0`. The container then ingests on first start. Widen the health-check window, because `/health` stays **503** until the file exists. Prefer baking at build so a restart does not depend on Hugging Face.

Do not pass `GROQ_API_KEY` as a build arg. `.dockerignore` already excludes `.env`.

### Variables (Railway service)

Set these on the service, not in the image.

| Variable | Value |
|---|---|
| `GROQ_API_KEY` | Secret from [console.groq.com/keys](https://console.groq.com/keys) |
| `LLM_PROVIDER` | `groq` |
| `PROMPT_VARIANT` | `v2_stricter_json` |
| `LOG_FORMAT` | `json` |
| `LOG_LEVEL` | `INFO` |
| `METRICS_TOKEN` | Long random string. `GET /metrics` stays on Railway and is not linked from Vercel. |
| `FORWARDED_ALLOW_IPS` | `*` |
| `CORS_ALLOW_ORIGINS` | `https://<project>.vercel.app` (no trailing slash). Add a custom domain later as a second comma-separated origin. |
| `WEB_CONCURRENCY` | `1` |
| `CACHE_TTL_SECONDS` | `600` |
| `RATE_LIMIT_PER_MINUTE` | `30` |
| `MAX_CANDIDATES` | `30` |

Leave `RECOMMENDER_API_URL` unset. That variable is for Streamlit.

### Groq quota

On the base developer plan, gpt-oss is about 8K tokens per minute and 1K requests per day. A v2 prompt over 30 candidates is about 2.5K tokens. The response cache absorbs repeat demo queries. A quota miss does not take the API down: the handler returns rating order and template text.

### What Railway runs

One container, role `api`:

- `POST /api/v1/recommendations`
- `GET /api/v1/options`
- `GET /health`
- `GET /metrics` (bearer token)
- `GET /docs`

BiteRank files are still in the image and still served at `/` on the Railway URL. That is harmless. Users should use the Vercel URL. Do not treat the Railway `/` page as the product UI, because a later CORS-only setup is what the Vercel page depends on.

---

## Frontend — Vercel

### Project settings

| Setting | Value |
|---|---|
| Root directory | `frontend` |
| Framework preset | Other |
| Install command | empty |
| Build command | Write `js/config.js` from `API_BASE` (below) |
| Output directory | `.` (the `frontend` folder itself) |
| Node | Default. Used only to write `config.js`. There is no app build. |

Build command:

```bash
node -e "require('fs').writeFileSync('js/config.js', 'window.BITERANK_API_BASE=' + JSON.stringify(process.env.API_BASE || '') + ';\n')"
```

### Variables (Vercel project)

| Variable | Environment | Value |
|---|---|---|
| `API_BASE` | Production | `https://<service>.up.railway.app` (no trailing slash) |

Do not put `GROQ_API_KEY` on Vercel. The key stays on Railway.

`frontend/vercel.json` must be deployed with the rewrite for `/static/(.*)`. Hash routes (`#/login`, `#/discover`) are client-side, so Vercel does not need a fallback to `index.html`.

Tailwind, fonts, and card photos load from public CDNs in the browser. Vercel only hosts the three app files plus `config.js`.

---

## Go-live checks

### Railway, before pointing the UI at it

`GET https://<service>.up.railway.app/health` returns **200**:

- `status`: `ok`
- `restaurants`: `12494`
- `llm_enabled`: `true`
- `llm_provider`: `groq`
- `llm_model`: `openai/gpt-oss-120b`
- `prompt_variant`: `v2_stricter_json`
- `version`: `1.0.0`

`llm_enabled: false` means the key did not reach the service. **503** means the dataset did not load. Read the Railway deploy log before retrying.

Happy path, from a machine (no CORS involved):

```bash
curl -s -X POST "https://<service>.up.railway.app/api/v1/recommendations" \
  -H "Content-Type: application/json" \
  -d "{\"location\":\"Indiranagar\",\"budget\":\"medium\",\"cuisine\":\"Italian\",\"min_rating\":3.5,\"additional_preferences\":\"family-friendly\",\"top_n\":3}"
```

Expect **200**, three cards, `meta.llm_used: true`, `meta.fallback_used: false`. Send the same body again and expect `meta.cache_hit: true`.

| Check | Expect |
|---|---|
| Location `Atlantis` | 200, empty list |
| `GET /metrics` with no token | 401 |
| `GET /metrics` with `Authorization: Bearer <METRICS_TOKEN>` | 200, no key and no user text |

### Vercel

Open `https://<project>.vercel.app`.

| Check | Expect |
|---|---|
| View source of `/static/js/config.js` (or `/js/config.js`) | `BITERANK_API_BASE` is the Railway URL |
| CSS and `app.js` | 200, not the HTML shell |
| Sign in (any local account) and open Discover | Footer shows restaurant count and `groq · openai/gpt-oss-120b` |
| Indiranagar, Italian, medium, rating ≥ 3.5 | Cards with explanations |
| Same search again | Cached result (footer or response meta) |
| Location Atlantis | Empty state |
| Browser devtools, the recommendations request | Request URL is the Railway host, status 200, and the response has `Access-Control-Allow-Origin: https://<project>.vercel.app` |

A console error of “CORS” or “Failed to fetch” with the Railway URL means `CORS_ALLOW_ORIGINS` does not match the page origin exactly (scheme, host, no path, no trailing slash).

A recommendations call that never leaves `*.vercel.app` means `API_BASE` was empty at build time. Set the variable and redeploy. Vercel does not inject env vars into an already written static file.

---

## After it is live

Watch Railway logs (JSON, one line per request) and `GET /metrics` on the Railway host:

| Signal | Meaning |
|---|---|
| Fallback rate climbing | Groq timeouts, 429s, or bad JSON. Users still get rating-ranked cards. |
| Cache hit rate | Repeat queries inside 10 minutes should not call Groq. |
| p95 total latency | Target under 8 seconds. Filter time stays well under 100 ms. |
| Token headroom | Near 8K tokens/min: lower `MAX_CANDIDATES` or rely on the cache. |

The cache, rate limiter, and metrics reset when the Railway replica restarts. The dataset does not: it is in the image.

Keep a single replica always running. A second replica would not share the in-memory cache or rate limit.

---

## Rollback

| Situation | Action |
|---|---|
| Bad UI | Vercel → Deployments → Promote the previous production deployment. |
| Wrong `API_BASE` | Fix the Vercel variable and redeploy. No Railway change. |
| Bad API config (key, CORS, log level) | Change Railway variables and redeploy. No image rebuild for env-only changes. |
| Bad API image | Railway → Deployments → roll back to the previous successful deployment. |
| Groq outage or quota | Leave both services up. The API falls back to rating order. |
| CORS mistake after a Vercel URL change | Update `CORS_ALLOW_ORIGINS` to the new origin and redeploy Railway. |

There is no database migration. Rollback is the previous Railway deployment plus the previous Vercel deployment.

---

## CI gate

`.github/workflows/ci.yml` on every push and pull request:

1. **test** — Python 3.12, `requirements.lock`, `pytest` with the LLM mocked.
2. **docker** — image build with `INGEST_AT_BUILD=0` (no Hugging Face in CI) and `push: false`.

CI does not deploy to Railway or Vercel and does not call Groq. Connect both hosts to the same branch only after the commit is green. The live Groq check is the curl in this plan.

---

## Production checklist

- [ ] `config.js` + `API_BASE` prefix in `app.js`, and `frontend/vercel.json` `/static` rewrite, are on the deployed commit
- [ ] CI is green on that commit
- [ ] Railway builder is the Dockerfile, one replica, health check `/health`
- [ ] `GROQ_API_KEY` and `METRICS_TOKEN` exist only on Railway
- [ ] `FORWARDED_ALLOW_IPS=*`
- [ ] `CORS_ALLOW_ORIGINS` is exactly the production Vercel origin
- [ ] Vercel root directory is `frontend`, and production `API_BASE` is the Railway origin
- [ ] `/health` shows about 12,494 restaurants and `llm_enabled: true`
- [ ] BiteRank on Vercel returns a Groq-backed result, then a cache hit
- [ ] `/metrics` on Railway returns 401 without the bearer token
- [ ] Previous Railway and Vercel deployments are still available for rollback

---

## Risks

| Risk | What to do |
|---|---|
| Hugging Face blocked during the Railway image build | Build arg `INGEST_AT_BUILD=0` and allow a longer first boot, or bake the Parquet in CI and change the Docker build to copy a committed artifact. Prefer a successful bake. |
| All users share one 429 | `FORWARDED_ALLOW_IPS` was left at the default `127.0.0.1`, so Railway’s proxy IP is the only client. Set it to `*`. |
| Vercel preview cannot search | Expected for 1.0. Add that preview origin to `CORS_ALLOW_ORIGINS`, or test on the production URL. |
| Recommendation POST proxied through Vercel | Do not add that rewrite. The browser must call Railway. |
| Groq daily cap during a demo | Cache, v2 prompt, `MAX_CANDIDATES`. Fallback keeps the page usable. |
| Second Railway replica | Unsupported until cache and rate limits leave process memory. |

---

## Out of scope for 1.0

- Streamlit on either host
- Vercel as an API proxy
- A second Railway replica, Redis, or a shared rate limiter
- Custom domains (add them later as an extra CORS origin and a Vercel/Railway domain)
- Preview-deployment CORS
- User accounts on the server
- Cities outside Bangalore

---

## Done when

1. `https://<project>.vercel.app` loads BiteRank, and its scripts and CSS return 200.
2. A search calls `https://<service>.up.railway.app` and shows dataset-backed cards with Groq explanations.
3. The same search is a cache hit.
4. Railway `/health` is 200 with Groq enabled, and `/metrics` requires `METRICS_TOKEN`.
5. `GROQ_API_KEY` is only in Railway variables, not in the image, Vercel, or logs.

---

## Local check (not the release)

Docker Compose still runs both roles on one machine and does not exercise CORS or the Vercel config. Use it to confirm the image boots:

```bash
docker compose up --build -d api
```

Then open `http://localhost:8000`. The release path is Railway + Vercel, after the frontend changes in this plan.
