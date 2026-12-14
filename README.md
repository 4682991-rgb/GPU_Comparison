# GPU Compare — Phase 2: Catalog & API

GPU specification comparison tool with a local SQLite-backed API.

## Run (development)

```bash
npm install
npm run dev
```

- Web: http://localhost:5173
- API: http://localhost:3001 (proxied through Vite at `/api`)

`npm run dev` starts both processes with `concurrently`.

## Production

```bash
npm run build
npm start
```

The API server serves the built frontend and the API from one origin: http://localhost:3001

Configuration (environment variables):

| Variable | Default | Description |
| --- | --- | --- |
| `PORT` | `3001` | HTTP port |
| `HOST` | `127.0.0.1` | Bind address (`0.0.0.0` in Docker) |
| `DB_FILE` | `server/data.db` | SQLite database path |
| `NODE_ENV` | — | Set to `production` to enable CSP and production headers |

## Deploy with Docker

```bash
docker compose up -d --build
```

- The app listens on port `3001`; put Caddy, Nginx or a platform proxy in front for HTTPS.
- SQLite lives in the named volume `gpu-data`, so it survives container rebuilds.
- Health check: `GET /api/health`.

Backup the database:

```bash
docker run --rm -v gpu-data:/data -v "$PWD":/backup alpine \
  tar czf /backup/gpus.tgz -C /data .
```

Run a single instance: SQLite is a local file database. For horizontal scaling, move to Postgres.

## Pages

- `/` — comparison of up to five GPUs with searchable pickers, best-value markers, an FP32 performance index under the table and shareable URLs (`?gpus=rtx-5090,rx-9070-xt`). Picker options are grouped by brand (NVIDIA → AMD → Intel) and sorted by FP32 performance within each brand.
- `/catalog` — full "Catalog" with server-side search, brand filters, VRAM filters (max and over 32GB) and sorting, paginated with "Show more". Any card can be added to the comparison in one click.

## API

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/health` | Status and GPU count |
| GET | `/api/gpus` | List GPUs (`q`, `brand`, `sort` query params) |
| GET | `/api/gpus/:id` | Single GPU or 404 |
| GET | `/api/brands` | GPU count per brand |

Query params:

- `q` — substring search over name, full name, brand, series and architecture (max 80 chars).
- `brand` — comma-separated list: `NVIDIA`, `AMD`, `Intel`.
- `sort` — `default`, `release_desc`, `release_asc`, `vram_desc`, `tdp_asc`, `name_asc`, `brand_power_desc`, `vram_seniority`.
- `vramMax` — only GPUs with VRAM ≤ N GB.
- `vramOver` — only GPUs with VRAM > N GB.
- `limit` — page size, 1–200.
- `offset` — page offset, default 0.

The response is always `{ items, total }`, where `total` is the full filtered count. Invalid brands, sort keys, limits or offsets return `400`.

## Stack

- React 19 + TypeScript + Vite
- Fastify 5 + built-in `node:sqlite` (Node 24+)
- SQLite database persists in `server/data.db` (gitignored) and is seeded from `src/data/gpus.json` on first start
- Components: `src/components`; API client: `src/api`; hooks: `src/hooks`
- Server: `server/app.ts` (routes), `server/db.ts` (schema/seed/migrations), `server/index.ts` (entry)
- Data tooling: `scripts/import-gpus.mjs`, `scripts/seed-db.ts`, curated overrides in `scripts/data/curated.json`

## Database lifecycle

- The first start creates the schema and seeds it from `src/data/gpus.json`.
- Later starts keep the existing database, so future edits are not overwritten.
- Schema changes use `PRAGMA user_version`; a version bump currently rebuilds the table (destructive migration).
- `npm run db:seed` re-seeds the database from JSON explicitly.

## Dataset

- 409 GPUs (2010 and newer): 250 NVIDIA, 151 AMD, 8 Intel.
  - 287 consumer desktop GPUs.
  - 51 workstation Quadro, 63 data-center Tesla/A100/H100, 8 mining CMP.
- Mobile, integrated, console and embedded models are excluded; professional
  cards are included and shown with a category badge.
- Specifications sourced from the open [dbgpu](https://github.com/painebenjamin/dbgpu) database (build 2025.12,
  based on TechPowerUp GPU Database), with manual corrections where vendor data differs.
- Release dates are retail launch dates for the originally curated 30 cards and TechPowerUp dates for the rest.
- Recommended PSU values follow vendor recommendations where known.
- Missing TDP/PSU values are stored as `null` and rendered as "—".
- `src/data/gpus.json` is the source of truth for seeding the database.
- `src/data/gpus.test.ts` validates uniqueness, completeness, date consistency and plausible value ranges.

### Updating the dataset

1. Export the dbgpu archive to JSON (one-time tooling, Python required):

```bash
pip download dbgpu==2025.12 --no-deps -d tmp
tar -xzf tmp/dbgpu-2025.12.tar.gz -C tmp
python -c "import pickle,json; data=pickle.load(open('tmp/dbgpu-2025.12/src/dbgpu/data.pkl','rb')); json.dump(data, open('all_gpus.json','w'), default=str)"
```

2. Regenerate the dataset:

```bash
npm run data:import -- --source all_gpus.json
npm run db:seed
npm test
```

The importer merges the archive with the curated overrides in `scripts/data/curated.json` and filters out
non-desktop, mobile, integrated, console, workstation and data-center models.

## Tests

```bash
npm test
```

39 tests:

- 19 UI tests for the comparison flow, catalog, VRAM filter and professional cards
- 15 API tests (Fastify injection: filtering, sorting, pagination, validation, 404)
- 3 dataset validation tests
- 2 SQLite lifecycle tests (seeding and persistence)

## Notes

- The comparison starts empty and shows a table skeleton until cards are picked.
- The comparison page mirrors its selection in the URL, so links can be shared and reloaded.
- Professional cards are marked with a category badge and listed last in the picker.
