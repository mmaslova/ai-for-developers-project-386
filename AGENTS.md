# Agent instructions

## Quality gates

- Run `mise run check` before considering a change complete. The same command is the CI gate.
- Do not disable lint rules or weaken checks to make a change pass. If an exception is truly needed, make it narrow, document the reason, and get a human decision.
- Do not hand-edit generated files. `internal/api/gen.go` is generated from `api/openapi.yaml` via `go generate ./internal/api/...`.

## Project layout

- Go backend: `cmd/server`, `internal/api`, OpenAPI spec in `api/openapi.yaml`.
- Frontend: `frontend/` (Vite + React + TypeScript). Install deps with `npm --prefix frontend ci`.
- Data is in-memory; restart resets bookings (project constraint).

## Useful commands

- `mise run fix` - safe autofixes (gofmt, oxfmt).
- `mise run check` - all quality gates (Go fmt/vet/golangci-lint/govulncheck, frontend lint/format/typecheck/build,
  OpenAPI lint, secrets, osv-scanner, actionlint, JSON schema checks, typos, rumdl, agnix).
