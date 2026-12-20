# One image: the Express API plus the built React client. Build from the repo root.
#   docker build -t lsg .

# ---- stage 1: build the client ----
FROM node:22-alpine AS client
WORKDIR /app
COPY client/package.json client/package-lock.json ./client/
RUN cd client && npm ci
COPY packages ./packages
COPY data ./data
COPY client ./client
RUN cd client && npm run build

# ---- stage 2: run the server ----
FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production \
    PORT=3001 \
    STATIC_DIR=/app/client/dist \
    SEED_DIR=/app/data
COPY server/package.json server/package-lock.json ./server/
RUN cd server && npm ci --omit=dev
COPY packages ./packages
COPY data ./data
COPY server ./server
COPY --from=client /app/client/dist ./client/dist
USER node
EXPOSE 3001
HEALTHCHECK --interval=15s --timeout=3s --start-period=10s \
  CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1
CMD ["node", "server/src/index.js"]
