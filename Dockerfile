FROM node:22-bookworm-slim
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY src src
COPY scripts/serve.js scripts/apply-sql.js scripts/edge.js scripts/
ARG GIT_SHA=dev
ENV GIT_SHA=$GIT_SHA
ENV HOST=0.0.0.0
CMD ["node", "scripts/serve.js"]
