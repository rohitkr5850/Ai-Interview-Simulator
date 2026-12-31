# Interview Studio

An AI powered interview practice workspace. Build a role specific mock interview, answer by typing or voice, receive a structured scorecard, and track progress across sessions.

## What’s inside

- Adaptive interview rounds: technical, behavioural, mixed, DSA coding, and system design at three experience levels
- Custom role, company, focus area, and job description context
- Voice dictation through the browser Speech Recognition API, with a text answer fallback
- DSA workspace with a JavaScript editor, line numbers, keyboard indentation, public sample tests in a network-blocked Web Worker, and progressive hints
- System-design canvas for requirements, components/data flow, data/interfaces, and scale/failure trade-offs
- Question-level scorecards, coding rubrics, recurring weak-skill insights, practice streaks, and one-click targeted rerounds
- Saved sessions with resume support, per question progress, and final feedback
- Personal insights for scores, roles, and completed rounds
- JWT authentication, optional Google sign in, request validation, rate limits, and security headers
- MySQL persistence through Sequelize; MySQL compatible TiDB is supported with TLS
- Optional one time import of the old MongoDB users and interview history

## Stack

- Client: React 19, Vite, Tailwind CSS, React Router
- API: Node.js 24.24+, Express, Sequelize 6, MySQL 8+ or TiDB
- AI: Groq when `GROQ_API_KEY` is present; a local prompt and transparent fallback works without an AI key. Coding sample cases run in the browser and are not hidden-test verification.

## Run locally

1. Install Node.js 24.24 or newer and MySQL. Create an empty database:

   ```sql
   CREATE DATABASE ai_interview_simulator CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
   ```

2. Install dependencies:

   ```bash
   npm run install-all
   ```

3. Copy `server/.env.example` to `server/.env` and set a long random `JWT_SECRET`. Set MySQL credentials. Copy `client/.env.example` to `client/.env`.

4. Create or upgrade the MySQL tables, then start the app:

   ```bash
   npm run db:migrate
   npm run dev
   ```

Client: `http://localhost:5173`  ·  API health: `http://localhost:5002/api/health`

## Move existing MongoDB data

The running API does not use MongoDB. If the old app has user accounts or interview sessions you need to keep, first point the MySQL environment variables at a **new, empty** MySQL database and run `npm run db:migrate`. Then set the old source URI and run:

```bash
MONGODB_URI='mongodb+srv://…' npm run db:import-mongodb
```

The importer only reads MongoDB. It refuses to import if either MySQL target table already contains rows, imports account password hashes without exposing them, remaps Mongo user IDs to MySQL IDs, and links the old sessions. It defaults to the Mongoose collections `users` and `interviewsessions`; set `MONGO_USERS_COLLECTION`, `MONGO_SESSIONS_COLLECTION`, or `MONGODB_DATABASE` if the old database uses different names. Keep the URI private and unset it after the import.

## Environment variables

### Server (`server/.env`)

| Variable | Required | Meaning |
| --- | --- | --- |
| `PORT` | No | API port, defaults to `5002` |
| `NODE_ENV` | No | Set to `production` in deployment |
| `JWT_SECRET` | Yes | At least 32 characters; keep private |
| `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Yes, unless using a URL | MySQL connection settings |
| `DATABASE_URL` or `MYSQL_URL` | Alternative | Full MySQL connection URL |
| `DB_SSL` | No | Set `true` when the MySQL provider requires TLS; TiDB Cloud is detected automatically |
| `FRONTEND_URL` | Yes in deployment | Allowed frontend origin, or comma separated origins |
| `GROQ_API_KEY` | No | Enables tailored AI generated questions and evaluation |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | No | Enables Google sign in |
| `GOOGLE_CALLBACK_URL` | No | Defaults to `http://localhost:5002/api/auth/google/callback` |

### Client (`client/.env`)

| Variable | Meaning |
| --- | --- |
| `VITE_API_URL` | API base URL including `/api`; defaults to `http://localhost:5002/api` |

## Database commands

```bash
npm run db:migrate
npm --prefix server run db:migrate:undo
```

Migrations are stored in `server/db/migrations`. Do not use `sequelize.sync({ alter: true })` in production; make schema changes with a new migration.

## API routes

| Method | Route | Purpose |
| --- | --- | --- |
| `GET` | `/api/health` | API and MySQL readiness |
| `POST` | `/api/auth/register` | Create an account |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/me` | Current profile |
| `PUT` | `/api/auth/profile` | Update practice profile |
| `POST` | `/api/interviews/start` | Start a configured session |
| `POST` | `/api/interviews/:sessionId/answer` | Save a text answer or a coding solution and get the next prompt |
| `POST` | `/api/interviews/:sessionId/hint` | Reveal the next coding hint for the current challenge |
| `GET` | `/api/interviews/analytics/overview` | Personal insights |
| `GET` | `/api/interviews` | Recent sessions |
| `GET` | `/api/interviews/:sessionId` | Load or resume a session |

Private routes use `Authorization: Bearer <token>`.

## Deployment notes

- Run `npm run db:migrate` as the backend release or pre-start command before starting `npm start`.
- Backend root directory: `server`; start command: `npm start` (or from repository root `npm --prefix server start`).
- Frontend root directory: `client`; build command: `npm run build`; output directory: `dist`.
- Set `VITE_API_URL` to the deployed API `/api` URL and set backend `FRONTEND_URL` to the deployed frontend origin.
- Add MySQL credentials, a 32+ character `JWT_SECRET`, and optional AI / Google credentials to the backend environment, never to the client.

## Project layout

```text
client/src/components  shared navigation and layout
client/src/pages       public, practice, history, profile, and insight screens
client/src/services    browser API clients
client/src/hooks       voice dictation
server/config          MySQL and Passport configuration
server/controllers     auth and interview flows
server/models          Sequelize models and associations
server/db/migrations   versioned SQL schema changes
server/scripts         one time legacy MongoDB import
server/services        AI provider and fallback logic
```
