# Agent instructions

## Verify before finishing

- Run `mise run check` (the same gate as `.github/workflows/ci.yml`). If `frontend/node_modules` is missing, run `mise run frontend-install` first.
- Apply safe autofixes with `mise run fix` (gofmt, oxfmt).
- Do not disable lint rules or weaken checks to make a change pass. Any exception must be narrow, documented with a reason, and approved by a human.
- Smoke test: `internal/smoke/smoke_test.go` builds and starts the backend and expects `GET /health` to return `{"status":"ok"}`. It runs as part of `mise run check`.

## Generated code and protected files

- `internal/api/gen.go` is generated from `api/openapi.yaml` via `go generate ./internal/api/...` using `internal/api/cfg.yaml`
  (`oapi-codegen` std-http-server + models). Never edit `gen.go` by hand.
- `.github/workflows/hexlet-check.yml` is service-owned: do not edit, delete, or rename it (and do not rename the repository).

## Architecture

- Backend: Go `net/http` service in `cmd/server` and `internal/api`. `cmd/server/main.go` wires `api.NewServer()` into
  `api.HandlerFromMux`; `internal/api/server.go` implements the generated `api.ServerInterface` and keeps meeting
  types/bookings in memory behind a mutex (restart resets data).
- Frontend: `frontend/` uses Vite + React 19 + TypeScript (`strict`) + React Router + Tailwind CSS 4 + shadcn-style UI.
  The `@` alias points to `frontend/src`.
- `frontend/src/lib/api.ts` calls `/api/...`; the Vite dev server proxies `/api` to `http://localhost:8080` and strips
  the prefix (`frontend/vite.config.ts`).
- UI routes: `/`, `/owner`, `/book`, `/bookings` (placeholder page for upcoming bookings).

## Run locally

- Backend: `go run ./cmd/server` (listens on `:8080`, override with `PORT`); check `curl http://localhost:8080/health`.
- Frontend: `npm --prefix frontend ci`, then `npm --prefix frontend run dev`.
- Codegen: `go generate ./internal/api/...` (uses pinned `oapi-codegen` v2.4.1).

## Domain constraints

- Single predefined owner; no auth, personal accounts, or external calendar integrations.
- Booking window: 14 calendar days; working hours 09:00-18:00 Moscow; slot length matches the chosen meeting type.
- Time intervals must never overlap, including different meeting types and concurrent requests; adjacent meetings are allowed.
- Data is in memory: restarting the process discards meeting types and bookings.

## Commits

- Use Conventional Commits: `<type>(<scope>): <summary>` (scope optional), e.g. `feat: add booking API`,
  `fix: handle slot overlap`, `ci: run quality gates`.
- Common types: `feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `revert`.
- The summary is short, imperative, lowercase, and without a trailing period.

## Agent skills

### Issue tracker

Issues live in this repo's GitHub Issues and are managed via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default canonical triage labels: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`.
See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
