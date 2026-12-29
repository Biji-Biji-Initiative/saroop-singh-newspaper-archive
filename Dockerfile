# syntax=docker/dockerfile:1

FROM node:26-trixie-slim AS dependencies

ENV NEXT_TELEMETRY_DISABLED=1
WORKDIR /app

COPY saroop-singh-archive/packages/web/package.json saroop-singh-archive/packages/web/package-lock.json ./
# Nothing here needs an install script: better-sqlite3 ships its compiled files.
RUN npm ci --ignore-scripts

FROM dependencies AS builder

ARG NEXT_PUBLIC_SITE_ORIGIN=https://saroop.mereka.dev
ENV NEXT_PUBLIC_SITE_ORIGIN=${NEXT_PUBLIC_SITE_ORIGIN} \
    ARCHIVE_DATA_DIR=/tmp/saroop-archive-build

COPY saroop-singh-archive/packages/web ./
RUN npm run build

FROM node:26-trixie-slim AS runner

ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0 \
    ARCHIVE_DATA_DIR=/data \
    NEXT_PUBLIC_SITE_ORIGIN=https://saroop.mereka.dev \
    ARCHIVE_PUBLIC_ORIGIN=https://saroop.mereka.dev

RUN apt-get update \
  && apt-get install -y --no-install-recommends curl gosu \
  && rm -rf /var/lib/apt/lists/* \
  && groupadd --system --gid 1001 nodejs \
  && useradd --system --uid 1001 --gid nodejs --home-dir /app nextjs

WORKDIR /app

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/content ./content
COPY --from=builder --chown=nextjs:nodejs /app/drizzle ./drizzle

COPY docker-entrypoint.sh /usr/local/bin/docker-entrypoint.sh
RUN mkdir -p /data \
  && chown nextjs:nodejs /data \
  && chmod 755 /usr/local/bin/docker-entrypoint.sh

# Last, so a new commit does not invalidate the layers above.
ARG ARCHIVE_COMMIT=unknown
ENV ARCHIVE_COMMIT=${ARCHIVE_COMMIT}
LABEL org.opencontainers.image.source=https://github.com/Biji-Biji-Initiative/saroop-singh-newspaper-archive

EXPOSE 3000

# The proxy drops the only container when it is marked unhealthy, so a busy
# moment on the shared server must not count as a failure. curl starts in a
# fraction of the time a second node process needs.
HEALTHCHECK --interval=30s --timeout=10s --start-period=60s --retries=5 \
  CMD ["curl", "-fsS", "-o", "/dev/null", "--max-time", "9", "http://127.0.0.1:3000/api/health"]

ENTRYPOINT ["docker-entrypoint.sh"]
CMD ["node", "server.js"]
