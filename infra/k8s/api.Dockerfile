# SimTest API (Express server wrapping the serverless handlers).
# Build context: repository root.
# docker build -f infra/k8s/api.Dockerfile -t <registry>/simtest-api:<tag> .
# Point NODE_IMAGE at your org's mirror if Docker Hub is restricted:
# docker build --build-arg NODE_IMAGE=my-registry/node:20-bookworm-slim ...
ARG NODE_IMAGE=node:20-bookworm-slim
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV npm_config_update_notifier=false
COPY package.json package-lock.json /
COPY shared/package.json ./shared/
COPY api/package.json ./api/
COPY client/package.json ./client/
RUN npm ci
COPY tsconfig.json /
COPY shared/ ./shared/
COPY api/ ./api/
RUN npm run build --workspace=shared \
 && npm run build --workspace=api \
 && npm prune --omit=dev

FROM ${NODE_IMAGE} AS runtime
ENV NODE_ENV=production PORT=3001 TMPDIR=/tmp
WORKDIR /app/api
RUN groupadd --system app && useradd --system --gid app --home-dir /app app
COPY --from=builder /app/node_modules /app/node_modules
COPY --from=builder /app/shared/package.json /app/shared/package.json
COPY --from=builder /app/shared/dist /app/shared/dist
COPY --from=builder /app/api/package.json /app/api/package.json
COPY --from=builder /app/api/dist /app/api/dist
# Scripts enable in-cluster DB bootstrap Jobs (setup-indexes / seed).
COPY --from=builder /app/api/scripts /app/api/scripts
USER app
EXPOSE 3001
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3001)+'/api/health').catch(()=>process.exit(1))"
CMD ["node", "dist/server.js"]