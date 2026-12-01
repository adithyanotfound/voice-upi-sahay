# Sahay: production image. Build and run with `docker compose up --build`.
FROM node:22-alpine AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

FROM node:22-alpine AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 \
    BUILD_STANDALONE=1
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM node:22-alpine AS run
WORKDIR /app
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
RUN addgroup -S sahay && adduser -S sahay -G sahay
COPY --from=build /app/public ./public
COPY --from=build --chown=sahay:sahay /app/.next/standalone ./
COPY --from=build --chown=sahay:sahay /app/.next/static ./.next/static
USER sahay
EXPOSE 3000
CMD ["node", "server.js"]
