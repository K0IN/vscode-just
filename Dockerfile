FROM node:22-alpine 

ENV PNPM_HOME=/root/.local/share/pnpm
ENV PATH="$PNPM_HOME:$PATH"

# TODO: add xvfb for integration tests
RUN apk update && \
  apk add just

WORKDIR /code
COPY package.json pnpm-lock.yaml ./
RUN --mount=type=cache,target=/root/.local/share/pnpm/store corepack enable && corepack prepare pnpm@10.25.0 --activate && pnpm install --frozen-lockfile

COPY . .

CMD [ "sleep", "infinity" ]
