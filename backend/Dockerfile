# syntax=docker/dockerfile:1.7
# ---- build: install everything, generate the Prisma client, compile -------------------------
FROM node:20-alpine AS build
WORKDIR /app
# Prisma picks its query engine from the system OpenSSL; without it, Alpine gets the wrong one.
RUN apk add --no-cache openssl
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci
COPY . .
RUN npm run build && npm prune --omit=dev

# ---- runtime: production deps + compiled output only, running as an unprivileged user ----
FROM node:20-alpine AS runtime
ENV NODE_ENV=production
WORKDIR /app
RUN apk add --no-cache openssl
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
COPY --from=build --chown=node:node /app/package.json ./package.json
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s \
  CMD wget -qO- "http://127.0.0.1:${PORT:-3000}/health" || exit 1
# Apply pending migrations, then start. `migrate deploy` never generates or resets anything.
# The Prisma CLI is a production dependency, so this uses the locked version — never a download.
CMD ["sh", "-c", "./node_modules/.bin/prisma migrate deploy && exec node dist/main.js"]
