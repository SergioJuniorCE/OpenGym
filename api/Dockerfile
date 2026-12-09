# Build the Go API from the repository root:
#
#   docker build -f api/Dockerfile .                   default: one static binary, no AI runtime
#   docker build -f api/Dockerfile --target coach .    plus node, the Claude Agent SDK and Codex
#
# The Claude adapter runs the SDK through a Node bridge embedded in the binary, so the coach target
# needs node and node_modules beside the binary (/app). The default target needs neither.
# Recovery codes: `docker compose exec api opengym-api recover "Their name"`.

FROM --platform=$BUILDPLATFORM golang:1.27-alpine AS build
ARG TARGETOS TARGETARCH
WORKDIR /src
COPY api/go.mod api/go.sum ./
RUN go mod download
COPY api/ ./
RUN CGO_ENABLED=0 GOOS=$TARGETOS GOARCH=$TARGETARCH go build -trimpath -ldflags="-s -w" -o /opengym-api .

# The opt-in target adds Node for the bridge, the pinned SDK and Codex with bubblewrap.
FROM node:26-alpine AS coach
WORKDIR /app
RUN apk upgrade --no-cache && apk add --no-cache bubblewrap \
 && adduser -D -H -s /sbin/nologin coach \
 && mkdir -p /coach-auth && chown coach:coach /coach-auth && chmod 700 /coach-auth
COPY api/package.json api/package-lock.json ./
RUN npm ci --omit=dev && npm install -g @openai/codex@0.160.0 && npm cache clean --force
VOLUME ["/coach-auth"]
COPY --from=build /opengym-api /app/opengym-api
RUN ln -s /app/opengym-api /usr/local/bin/opengym-api
ENV PORT=3000
EXPOSE 3000
CMD ["opengym-api"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --spider -q "http://127.0.0.1:${PORT}/api/health" || exit 1

# Last, so a plain build gives the runtime-free image. The coach user stays: jobs refuse to run
# without it, the fixture provider included.
FROM alpine:3 AS default
WORKDIR /app
RUN apk upgrade --no-cache && adduser -D -H -s /sbin/nologin coach
COPY --from=build /opengym-api /app/opengym-api
RUN ln -s /app/opengym-api /usr/local/bin/opengym-api
ENV PORT=3000
EXPOSE 3000
CMD ["opengym-api"]
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD wget --spider -q "http://127.0.0.1:${PORT}/api/health" || exit 1
