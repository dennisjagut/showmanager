# The Next.js frontend. Build from the project root: docker build -f deploy/web.Dockerfile .
FROM node:22-slim AS build
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY package.json package-lock.json ./
RUN npm ci
COPY next.config.ts postcss.config.mjs tsconfig.json ./
COPY messages ./messages
COPY public ./public
COPY src ./src
RUN npm run build

FROM node:22-slim
WORKDIR /app
# Docker sets HOSTNAME to the container ID, but the server has to listen on all addresses
ENV HOSTNAME=0.0.0.0
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
USER node
EXPOSE 3000
# The manifest needs neither a login nor the API
HEALTHCHECK --timeout=5s --start-period=30s --start-interval=1s \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/manifest.webmanifest').then((r) => process.exit(r.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
