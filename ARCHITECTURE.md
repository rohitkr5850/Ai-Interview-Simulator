# Architecture

Interview Studio is a React SPA backed by an Express API. The API owns authentication, interview state, AI calls, scoring, and persistence. MySQL is the source of truth; the browser stores only the signed JWT and public user profile.

```text
React + Vite
  ├── AuthContext / ThemeContext
  ├── pages and reusable layout
  └── Axios service layer ── Bearer JWT ──▶ Express API
                                      ├── validation + rate limits + Helmet
                                      ├── auth and interview controllers
                                      ├── Groq interview service (local fallback)
                                      └── Sequelize ──▶ MySQL / TiDB
```

## Request flow

1. The client calls a route through `client/src/services`.
2. Public auth endpoints validate input. Protected routes validate the bearer JWT and load the corresponding Sequelize user.
3. Controllers check ownership and input, then call the AI service or the database.
4. Interview prompts and feedback are saved as JSON columns, while indexed relational columns support history and analytics queries. Coding submissions, public example-test summaries, revealed hints, and question-level feedback live in the existing JSON session fields; no schema migration is needed for these additions.
5. The controller returns a stable JSON response; client pages render loading, empty, success, and error states inline.

## Data model

### `users`

Integer primary key, unique email and optional Google ID, password hash, name, role, experience level, completed interview count, and timestamps.

### `interview_sessions`

Integer primary key and indexed foreign key to `users`; role, difficulty, type, optional company/job context, question and answer JSON, conversation history, feedback, score, status, completion time, and timestamps. Deleting a user cascades to their sessions.

Migrations are under `server/db/migrations`; the Sequelize CLI records applied migrations in `sequelize_meta`. Schema changes should be new migrations, not runtime model synchronization.

## AI and fallback behavior

With `GROQ_API_KEY`, `server/services/aiService.js` calls Groq chat completions to generate conversational and system-design prompts and evaluate completed rounds. If the key is not set or the provider call fails, deterministic role-aware fallback prompts and a transparent heuristic scorecard keep the flow usable. DSA prompts come from the local challenge bank. The browser runs only public JavaScript examples in a sandboxed, network-blocked Web Worker with a time limit; the server labels those reported results unverified. Coding and design drafts are saved in browser storage until submission.

## Practice modes

- Technical, behavioural, and mixed sessions use adaptive follow-up prompts based on the conversation.
- Coding sessions serve curated DSA prompts, preserve source code and explanations in MySQL JSON, reveal hints one at a time, and score correctness/complexity/edge-case/explanation dimensions when Groq is configured.
- System-design sessions use a structured canvas and a follow-up interviewer that probes requirements, architecture, data, reliability, and trade-offs.
- The scorecard lists feedback per question and links directly into a focused retry. Analytics aggregates recurring missed topics and a daily practice streak.

## Legacy database import

The application no longer connects to MongoDB at runtime. `server/scripts/import-mongodb.js` is a separate, explicit one-time importer. It reads the old Mongoose `users` and `interviewsessions` collections, maps user references to new integer IDs, and imports only if the target MySQL user and session tables are empty. It never drops or writes to the MongoDB source.

## Security and operations

- Passwords use bcrypt hashes; JWT signing requires a 32 character secret.
- Helmet, CORS allowlisting, JSON body limits, and API/auth rate limits are enabled.
- TiDB Cloud connections use TLS; provider CA handling can be supplied through the MySQL URL/environment if required.
- `GET /api/health` checks both API availability and MySQL authentication.
- `FRONTEND_URL` accepts a comma separated origin allowlist.
