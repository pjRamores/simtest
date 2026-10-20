# SimTest client (Vite SPA served by unprivileged nginx).
# Build context: repository root.
#   docker build -f infra/k8s/client.Dockerfile -t <registry>/simtest-client:<tag> .
# Point base images at your org's mirror if Docker Hub is restricted:
#   docker build --build-arg NODE_IMAGE=my-registry/node:20-bookworm-slim \
#                   --build-arg NGINX_IMAGE=my-registry/nginx-unprivileged:1.27-alpine ...
ARG NODE_IMAGE=node:20-bookworm-slim
ARG NGINX_IMAGE=nginxinc/nginx-unprivileged:1.27-alpine
FROM ${NODE_IMAGE} AS builder
WORKDIR /app
ENV npm_config_update_notifier=false
COPY package.json package-lock.json ./
COPY shared/package.json ./shared/
COPY api/package.json ./api/
COPY client/package.json ./client/
RUN npm ci
COPY tsconfig.json ./
COPY shared/ ./shared/
COPY client/ ./client/
RUN npm run build --workspace=shared \
  && npm run build --workspace=client

FROM ${NGINX_IMAGE} AS runtime
COPY infra/k8s/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=builder /app/client/dist /usr/share/nginx/html
EXPOSE 8080