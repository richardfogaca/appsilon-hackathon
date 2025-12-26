FROM node:20-alpine

ENV PNPM_HOME="/pnpm"
ENV PATH="$PNPM_HOME:$PATH"
RUN corepack enable && corepack prepare pnpm@9.15.1 --activate

WORKDIR /app

COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY tsconfig.base.json ./

COPY packages/bridge/package.json ./packages/bridge/
COPY packages/agents/package.json ./packages/agents/
COPY packages/widget/package.json ./packages/widget/
COPY packages/server/package.json ./packages/server/

RUN --mount=type=cache,id=pnpm,target=/pnpm/store \
    pnpm install --frozen-lockfile

COPY packages ./packages

RUN pnpm --filter @shiny-ai/bridge build && \
    pnpm --filter @shiny-ai/agents build && \
    pnpm --filter @shiny-ai/widget build

EXPOSE 3000
ENV PORT=3000
ENV HOSTNAME="0.0.0.0"

WORKDIR /app/packages/server

CMD ["pnpm", "dev"]
