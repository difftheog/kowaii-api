# syntax=docker/dockerfile:1.7

FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update \
    && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund --ignore-scripts

# Production-only dependencies for the API/worker runtime image.
FROM deps AS prod-deps
RUN npm ci --omit=dev --no-audit --no-fund --ignore-scripts

FROM deps AS build
WORKDIR /app
COPY tsconfig.json tsconfig.build.json ./
COPY prisma ./prisma
COPY src ./src
RUN npx prisma generate
RUN npm run build

# The one-shot `migrate` Compose service targets this stage because it needs
# the Prisma CLI (a devDependency). API/worker runtime images do not ship it.
FROM build AS migrate

FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production \
    PORT=3000 \
    HOST=0.0.0.0 \
    WORK_DIR=/data/work
WORKDIR /app

# Debian's ffmpeg package includes ffprobe, libx264 and AAC encoders.
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ffmpeg \
        ca-certificates \
        openssl \
        curl \
        tini \
    && rm -rf /var/lib/apt/lists/* \
    && ffmpeg -version | head -n 1 \
    && ffprobe -version | head -n 1

COPY --from=build /app/package.json /app/package-lock.json ./
COPY --from=prod-deps /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/prisma ./prisma
COPY public ./public
# Use the client generated in the build stage (including its Linux query engine).
RUN rm -rf node_modules/.prisma
COPY --from=build /app/node_modules/.prisma ./node_modules/.prisma
# The Prisma CLI and its config dependencies belong to the migrate stage only.
RUN rm -rf node_modules/prisma node_modules/@prisma/config node_modules/deepmerge-ts \
        node_modules/effect node_modules/c12 node_modules/empathic node_modules/.bin/prisma

RUN mkdir -p /data/work \
    && chown -R node:node /app /data/work

USER node
EXPOSE 3000

ENTRYPOINT ["/usr/bin/tini", "--"]
# Override with: node dist/worker.js (migrations use the `migrate` stage/image).
CMD ["node", "dist/server.js"]
