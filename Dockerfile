# ============================================================
# SIDAPUR - Multi-stage production image
#
# Menghasilkan dua target yang dipakai docker-compose.prod.yml:
#   - `builder`  : berisi Prisma CLI + seed, dipakai service `migrate`
#                  yang berjalan sekali saat deploy.
#   - `runner`   : image aplikasi yang ramping (Next.js standalone).
# ============================================================

# ---- Stage 0: base ------------------------------------------
# openssl dibutuhkan oleh Prisma query engine.
FROM node:22-bookworm-slim AS base
RUN apt-get update && apt-get install -y --no-install-recommends openssl \
    && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1


# ---- Stage 1: dependencies ----------------------------------
FROM base AS deps
WORKDIR /app
# Skema Prisma ikut disalin karena `postinstall` menjalankan `prisma generate`.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci


# ---- Stage 2: build -----------------------------------------
# Stage ini juga dipakai langsung sebagai image `migrate` karena sudah
# memuat Prisma CLI beserta seluruh dependency transitifnya.
FROM base AS builder
WORKDIR /app
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Kompilasi seed script TypeScript -> dist-seed/seed.js sehingga bisa
# dijalankan dengan `node` biasa tanpa tsx.
RUN npx tsc --project tsconfig.seed.json

# Nilai dummy: `next build` tidak menyentuh database, tetapi beberapa modul
# membacanya saat import. Nilai asli diinject saat runtime oleh compose.
ENV DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public"
ENV NEXTAUTH_SECRET="build-time-placeholder"
RUN npm run build


# ---- Stage 3: runner ----------------------------------------
# Hanya berisi hasil standalone Next.js — Prisma Client dan query engine
# sudah ikut di dalamnya, sedangkan Prisma CLI tidak diperlukan di sini
# karena migrasi dijalankan oleh service `migrate`.
FROM base AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000
ENV HOSTNAME=0.0.0.0

RUN groupadd --system --gid 1001 nodejs \
    && useradd --system --uid 1001 --gid nodejs nextjs

COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static
COPY --from=builder --chown=nextjs:nodejs /app/public ./public

USER nextjs
EXPOSE 3000

CMD ["node", "server.js"]
