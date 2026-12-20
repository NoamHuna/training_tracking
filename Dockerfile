# Production image: the app built once and started with "next start".
# Used on the server by docker-compose.prod.yml (development uses docker/Dockerfile.dev).
# node:22-bookworm works on both Intel/AMD and ARM servers (Oracle's Ampere),
# and already includes OpenSSL, which Prisma needs (same image as development).
FROM node:22-bookworm

WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

# Packages first, so they are installed again only when package-lock.json changes.
COPY package.json package-lock.json ./
COPY prisma ./prisma
RUN npm ci

# The code, then the build.
COPY . .
RUN npm run build

ENV NODE_ENV=production
EXPOSE 3000
CMD ["sh", "docker/start.sh"]
