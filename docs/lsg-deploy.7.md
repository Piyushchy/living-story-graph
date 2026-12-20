LSG-DEPLOY(7)                 Miscellaneous                 LSG-DEPLOY(7)

# NAME

deploy - run the server, with or without Docker

# DOCKER

    docker compose up --build         then open http://localhost:3001

Two containers: `mongo` (data in the `mongo-data` volume) and `app` (the API and
the built client on one port). The app waits for Mongo's health check.
The first start fills an empty database with the sample chapter; set
`SEED: "0"` in `docker-compose.yml` to start empty.

    docker build -t lsg .             just the app image (build from the repo root)

# WITHOUT DOCKER

    cd client && npm install && npm run build
    cd ../server && npm install
    STATIC_DIR=../client/dist npm start        in-memory store, http://localhost:3001

Add `MONGO_URL=mongodb://localhost:27017` to use MongoDB.

For development, run `npm start` in `server/` and `npm run dev` in `client/`.
Vite proxies `/api` to port 3001, and the page reloads as you edit.

# ENVIRONMENT

    PORT        3001                      listen port
    MONGO_URL   (empty)                   empty = in-memory store, lost on restart
    MONGO_DB    lsg                       database name
    SEED        1                         0 = do not fill an empty database
    SEED_DIR    ../../data                where the sample story lives
    STATIC_DIR  (empty)                   serve the built client from here

# STORES

A store is five functions: `all`, `get`, `put`, `del`, `count`, plus `close`.
`server/src/store/memory.js` and `mongo.js` implement them, and nothing else in
the server knows which one it has. Adding another database means one new file.

# TESTS

    npm test                          core + server, no database needed
    MONGO_URL=mongodb://localhost:27017 npm --prefix server test
                                      also runs the store contract against MongoDB

# SEE ALSO

lsg-api(7)
