# ============================================
# DRESDEN TITANS - PRODUCTION DOCKERFILE
# Next.js 14+ | Prisma | Standalone-Output
# ============================================

# -------------------------------------------------
# 1. BASE IMAGE
# -------------------------------------------------
FROM node:24-alpine AS base

# Alpine braucht libc6-compat für Prisma's native Binaries
# openssl ist zwingend für die Prisma Query Engine
RUN apk add --no-cache libc6-compat openssl

# WICHTIG: pnpm über Corepack aktivieren (wird ab Node 16 mitgeliefert)
RUN corepack enable && corepack prepare pnpm@9.15.2 --activate

# -------------------------------------------------
# 2. DEPENDENCIES (maximiert Docker-Cache)
# -------------------------------------------------
FROM base AS deps
WORKDIR /app

# Nur Package-Dateien zuerst kopieren -> Cache bleibt bei Code-Änderungen gültig
COPY package.json pnpm-lock.yaml* ./
COPY prisma ./prisma/

# --ignore-scripts verhindert, dass Postinstall-Hooks während ci laufen
# sharp wird explizit für Next.js Image Optimization installiert (10x schneller als Squoosh)
# Statt npm ci:
RUN --mount=type=cache,id=pnpm,target=/root/.local/share/pnpm/store \
    pnpm install --frozen-lockfile --ignore-scripts && \
    pnpm install sharp --include=optional && \
    npx prisma generate

# -------------------------------------------------
# 3. BUILDER
# -------------------------------------------------
FROM base AS builder
WORKDIR /app

# Nur node_modules aus deps (nicht den ganzen Source)
COPY --from=deps /app/node_modules ./node_modules
COPY --from=deps /app/package.json ./package.json
COPY . .

# Build-Args für flexible CI/CD-Pipelines
ARG NEXT_TELEMETRY_DISABLED=1
ARG NODE_ENV=production

ENV NEXT_TELEMETRY_DISABLED=${NEXT_TELEMETRY_DISABLED}
ENV NODE_ENV=${NODE_ENV}

# Standalone-Build (setzt voraus: output: 'standalone' in next.config.mjs)
RUN npm run build

# -------------------------------------------------
# 4. RUNNER (Minimal & Härtung)
# -------------------------------------------------
FROM base AS runner
WORKDIR /app

# Metadaten für bessere Observability
LABEL org.opencontainers.image.title="Dresden Titans Web"
LABEL org.opencontainers.image.description="Next.js Production Build"
LABEL org.opencontainers.image.vendor="Dresden Titans"

# Sicherheit: System-User ohne Login-Shell
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 --ingroup nodejs nextjs && \
    mkdir -p /app/.next/cache/images && \
    chown -R nextjs:nodejs /app

# Laufzeit-Variablen
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV HOSTNAME=0.0.0.0
ENV PORT=3000
# Performance: Erlaube Node bis zu 768MB Heap zu nutzen (Container Limit ist 1G)
ENV NODE_OPTIONS="--max-old-space-size=768"

# Next.js Standalone kopiert nur gebundelte Dependencies.
COPY --from=builder --chown=nextjs:nodejs /app/public ./public
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/@prisma ./node_modules/@prisma

# sharp für Next.js Image Optimization (native Alpine-Binary)
COPY --from=builder --chown=nextjs:nodejs /app/node_modules/sharp ./node_modules/sharp

USER nextjs

EXPOSE 3000

# Healthcheck für Docker Compose / Kubernetes / Watchtower
HEALTHCHECK --interval=30s --timeout=5s --start-period=45s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Signal-Handling: Wird durch `init: true` in docker-compose.yml abgedeckt.
CMD ["node", "server.js"]