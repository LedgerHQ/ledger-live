# Build context is the repository root: docker build -f apps/web-tools/Dockerfile .
# The npmrc build secret (JFrog registry) is mounted only for the install steps.
FROM jfrog.ledgerlabs.net/ossproxy-oci-proxy-dockerio/node:26.15.0-slim@sha256:d1bc497dd8ceb2b022365a924f667bca16d1cfe64079911ede70f426a8346818 AS build

WORKDIR /app
ENV CI=true \
    HUSKY=0 \
    NX_DAEMON=false \
    NX_NO_CLOUD=true
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    npm install -g pnpm@12.23.0

COPY . .
RUN --mount=type=secret,id=npmrc,target=/root/.npmrc \
    pnpm install --frozen-lockfile -F "@ledgerhq/web-tools..." -F "@ledgerhq/ledger-live"

RUN pnpm exec nx run @ledgerhq/web-tools:build --skip-nx-cache

FROM jfrog.ledgerlabs.net/ossproxy-oci-proxy-dockerio/nginx/nginx-unprivileged:1.31.11-alpine3.24@sha256:49e1d0154e09907c0042c8ac6c48b760c3f1a36d0859bbe29be7738134d794b8

COPY apps/web-tools/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/apps/web-tools/dist /usr/share/nginx/html

USER 101
EXPOSE 8080
