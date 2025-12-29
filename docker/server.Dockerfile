FROM node:20-alpine

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.1 --activate

WORKDIR /app

# Copy package files for dependency installation
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./

COPY packages/bridge/package.json ./packages/bridge/
COPY packages/agents/package.json ./packages/agents/
COPY packages/widget/package.json ./packages/widget/
COPY packages/server/package.json ./packages/server/

# Install dependencies
RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

# Copy source code
COPY packages ./packages

# Build all packages in order
RUN pnpm --filter @shiny-ai/bridge build && \
    pnpm --filter @shiny-ai/agents build && \
    pnpm --filter @shiny-ai/widget build && \
    pnpm --filter @shiny-ai/server build

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"
ENV NODE_ENV=production

WORKDIR /app/packages/server

# Run production server
CMD ["pnpm", "start"]
