# openGym Go API

The backend uses Laravel for Go and stores accounts and workout data under `DATA_DIR`.

- Start the Compose stack from the repository root or run `go run .` in `api/` for development.
- Run `go test ./...` for the Go suite and `npm test` for HTTP acceptance tests.
- `routes/` wires the feature packages, `bootstrap/` configures Laravel, and `serve/` starts the HTTP listener.
- After editing `openapi.yaml`, run `node scripts/build-api-docs.mjs` from the repository root.
- After editing Coach prompts or the exercise catalogue, run `node scripts/build-coach-assets.mjs` at the root, then `go generate ./coachkit ./coachlib` in `api/`.
- The optional Coach image includes the Claude Agent SDK bridge and Codex CLI. The default image runs the Go binary directly.
