# Production Google Cloud Run container for the BVA Unified API
# Connects securely to the original Google Cloud SQL PostgreSQL instance via Unix socket
# (--add-cloudsql-instances=PROJECT:REGION:INSTANCE).

FROM node:22-bookworm-slim AS runtime

WORKDIR /app

# Install runtime dependencies cleanly using package.json
COPY package.json ./
RUN npm install --omit=dev --no-audit --no-fund \
  && npm install --no-save --no-audit --no-fund tsx@4.21.0 \
  && npm cache clean --force

# Copy only server runtime files (never copy .env, local SQLite files, or build artifacts)
COPY server.ts ./
COPY firebase-applet-config.json ./
COPY src ./src
COPY db ./db

ENV NODE_ENV=production
ENV API_ONLY=true
ENV BVA_DB_MODE=cloudsql
ENV PORT=8080

# Run as non-root user
USER node

EXPOSE 8080

CMD ["npx", "--no-install", "tsx", "server.ts"]
