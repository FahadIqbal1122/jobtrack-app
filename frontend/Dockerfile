# ---- Stage 1: build — Node compiles the React app into static files (dist/) ----
FROM node:24-alpine AS build
WORKDIR /app

# Dependencies first for layer caching; npm ci = exact install from the lockfile
COPY package.json package-lock.json ./
RUN npm ci

COPY . .
RUN npm run build

# ---- Stage 2: runtime — nginx serves dist/ and proxies /api to the API (no Node shipped) ----
# "unprivileged" image runs as non-root user 101 and listens on 8080
FROM nginxinc/nginx-unprivileged:alpine AS runtime

USER root
RUN apk upgrade --no-cache
USER 101

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 8080
HEALTHCHECK --interval=10s --timeout=3s \
  CMD ["wget", "-qO-", "http://127.0.0.1:8080/healthz"]
