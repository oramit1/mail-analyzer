# Claims Triage

Classifies incoming insurance claim mails by priority and team. See [context/architecture.md](context/architecture.md).

Requires Node 22.13 or later and Docker.

## Run

```sh
cp .env.example .env
docker compose up -d
cd server && npm install && npm start   # http://localhost:3000
cd client && npm install && npm run dev # http://localhost:5173, in a second terminal
```

If port 5432 is already in use, skip `docker compose` and create a `mail_analyzer` user and database in the PostgreSQL that is running, or point `DATABASE_URL` elsewhere.

## Send mock mails

With the server running, from `server/`:

```sh
npm run mail:send -- all    # the 8 sample mails
npm run mail:send -- 1      # one sample mail
npm run mail:send -- fail   # the fake classifier throws on it
```

## Check

From `server/`: `npm run typecheck` and `npm test`.
