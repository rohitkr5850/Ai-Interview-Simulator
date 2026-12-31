# Interview Studio implementation roadmap and tracker

Last updated: 2026-12-30  
Active branch: `revamp-ai-interview-simulator`  
Database direction: MySQL + Sequelize only. Do not migrate back to MongoDB.

## Working rules

- Implement in dependency order and update this tracker at every phase boundary.
- Preserve current user and interview records. Use additive, versioned migrations; never run destructive schema changes against production.
- Keep optional paid services disabled until configured. A visible control must either work or say clearly why it is unavailable.
- Never execute candidate code inside the Express process. Do not represent client-reported examples as hidden-test verification.
- Keep recording off by default; ask for explicit consent before any recording or upload.
- Do not claim AI results are hiring predictions, verified company questions, emotion/personality analysis, or correctness proofs without evidence.
- Do not commit, push, deploy, or switch branches without the user's instruction.

## Repository audit snapshot

### Existing structure and behavior

- React 19 + Vite + Tailwind client; Express 4 + Sequelize 6 + MySQL server; Groq is the only implemented hosted AI provider. Browser Speech Recognition is used for speech-to-text.
- Existing pages cover landing, sign-in/up, dashboard, interview setup/session/history, analytics and profile. There is no existing resume, coach, roadmap, question-bank, reports, privacy-settings or admin workspace.
- `User` and `InterviewSession` are the only Sequelize models. One initial MySQL migration creates both tables and indexes session ownership/status. Interview questions, answers, history and feedback are JSON columns. Preserve these records; introduce normalized tables only as each feature needs them.
- Existing interview tracks include Technical, HR, Mixed, Coding and System Design. Coding has seven local JavaScript challenges, a browser-isolated public-example runner, progressive hints and AI code feedback. It has no trusted hidden-test judge. System Design has a structured text canvas but no diagram editor.
- Existing dashboard/analytics include basic scores, role/mode mix, recurring feedback topics and streak. Interview history is capped at 100 without cursor pagination. Analytics scans recent feedback rows.
- Groq calls, prompt construction, fallbacks and evaluation live together in `server/services/aiService.js`. Responses are parsed and partly normalized, but there is no schema library, prompt-version registry, token/cost ledger, retry policy or provider abstraction.
- API has Helmet, JSON request limits, CORS allowlist, basic in-process rate limits and `/api/health`. Limits are process-local; `/api/health` performs a DB query and there is no separate readiness/monitoring endpoint.
- Password auth uses bcrypt and a 30-day signed JWT kept in browser localStorage. OAuth returns a JWT in the callback URL. There is no refresh rotation, server-side session revocation, email verification, password reset, account/data deletion or export.
- No automated test suite, Docker setup, CI workflow, OpenAPI spec or structured logging was found. Existing `server/.env` was deliberately not read or copied into documentation.
- The working tree already contains substantial uncommitted MySQL migration, UI refresh, auth, DSA and System Design work. All of it is user work in progress and must be preserved; this roadmap does not reset or replace it.

### Current implementation status by requested feature

| # | Feature | Status at audit | Main gap |
|---|---|---|---|
| 01 | Conversational voice | Partial | Speech-to-text only; no spoken interviewer, VAD, device controls or waveform |
| 02 | Video interview | Not implemented | No device room or consent flow |
| 03 | Resume intelligence | Partial | Local PDF/DOCX extraction, owned MySQL storage, skill matching and delete exist; no verified employment claims or tailored practice plan |
| 04 | Company prep | Partial | Setup accepts company/context; no dedicated, sourced tracks; company/job context is not in final evaluator |
| 05 | Adaptive engine | Partial | Follow-ups use conversation, but no topic ledger, summary budget or strategy adaptation |
| 06 | Coding platform | Partial | JS-only challenges and public examples; no trusted execution service or hidden tests |
| 07 | System Design | Partial | Structured answers, interactive drag-and-connect canvas, MySQL answer persistence, review and SVG export exist; eight evidence-backed architecture dimensions are scored; richer freeform whiteboard tools remain pending |
| 08 | Scoring | Partial | Evidence-backed weighted rubric scores now exist for non-coding and System Design; richer HR/communication metrics and per-score explanations remain pending |
| 09 | Communication analysis | Partial | Voice answers now receive local filler, repeated-word, structure cue and speech-pace estimates; no trends dashboard or pause-duration tracking |
| 10 | Career coach | Not implemented | No consent-controlled history context or persistent conversations |
| 11 | Preparation roadmap | Not implemented | No plan/task persistence or progress adjustments |
| 12 | Readiness assessment | Not implemented | No defensible readiness calculation/data coverage explanation |
| 13 | Question bank | Not implemented | No searchable, saved/revision library |
| 14 | Interview modes | Partial | Five modes exist; rapid-fire, deep-dive, panel, managerial and interviewer styles are missing |
| 15 | Reports | Partial | Plain-text export only; no PDF or revocable share links |
| 16 | Analytics | Partial | Basic trends/distributions only; no date filters, mastery or communication/coding comparisons |
| 17 | Gamification | Partial | Streak only; no anti-farming XP, goals or achievements |
| 18 | Languages | Not implemented | Prompts and speech default to English |
| 19 | Security/privacy | Partial | Basic auth/validation/limits exist; token lifecycle, reset/verification, user data controls and upload security are missing |
| 20 | SaaS architecture | Partial | Health check and model indexes exist; AI monolith, no test/CI/API docs/monitoring/background work |

## Phase tracker

### Phase 1 — Audit, security, reliability, database and design system

Status: **Complete**

- [x] Inspect repository, routes, models, migration, auth, AI, client services/pages, env examples and deployment files.
- [x] Record feature gaps and existing partial work above.
- [x] Preserve current branch and working-tree edits.
- [x] Correct shared input icon padding and reduce oversized global/auth UI scale (2026-12-30).
- [x] Add baseline automated test tooling and tests for existing auth/session ownership/validation paths.
- [x] Remove OAuth bearer token from redirect URL using an HttpOnly cookie session (the OAuth callback no longer puts a credential in the URL).
- [x] Replace long-lived localStorage bearer lifecycle with short access + rotating refresh session design, compatible with local and Vercel/Render origins.
- [x] Add additive session schema/migration, revoke/logout-all behavior, ownership and expiry indexes.
- [x] Tighten auth/cookie/CSRF/CORS policy and config validation without breaking local dev.
- [x] Add request IDs, safe structured logs and redact AI/provider/auth secrets from error paths.
- [x] Separate liveness from DB readiness and add graceful timeout/retry behavior.
- [x] Add safe pagination and duplicate-submission protection for interviews.
- [x] Run relevant tests, lint, migration against the configured local development database, and production client build.

### Phase 2 — AI, adaptive interviews, evaluation, resume and company prep

Status: **In progress**

- [ ] Split AI provider, prompts, question generation, summarization and evaluators into modules.
- [x] Validate provider outputs against explicit schemas and make fallback/unavailable states honest.
- [x] Add prompt versioning, token/context budgeting and a covered-topic ledger.
- [ ] Add adaptive difficulty and duplicate-topic/question controls.
- [x] Add rubric-based question feedback with evidence, gaps and improved answers.
- [x] Add validated answer dimensions and weighted question/overall scores; do not score answers by length.
- [x] Add local-only PDF/DOCX text extraction, bounded resume insights, account-owned MySQL storage and deletion. Resume text is not sent to hosted AI.
- [x] Add optional resume-based opening questions from detected skill names and an in-browser resume/job skill keyword comparison.
- [ ] Add sourced company prep tracks and clearly label generated practice.
- [ ] Company/job text in the final external AI scoring prompt is currently blocked by an automatic privacy review; do not bypass it. Revisit only if a compliant, user-controlled safe design becomes available.

### Phase 3 — Voice, video, communication and language

Status: **In progress**

- [ ] Add browser-native speech synthesis, replay/interrupt, real-time transcript and text fallback.
- [x] Add an on-demand read-aloud, replay and stop control for the current question using browser-native speech synthesis; text remains available and audio is never auto-played.
- [x] Show live interim speech-recognition text while dictating; keep manual text entry available.
- [ ] Add voice activity/silence behavior where supported, microphone test/selection and speaking/listening state.
- [ ] Add camera/mic preview and preflight checks; recording stays off until explicit consent.
- [x] Add local, browser-estimated filler/repetition counts and behavioral structure cues for voice answers; keep speech-pace blank when browser timing is unavailable.
- [ ] Add trends, pause-duration tracking where reliable, and accessible interpretation across repeated sessions.
- [ ] Add optional local playback with clear consent and retention controls.
- [ ] Add independently selectable interview, answer, voice and feedback languages.

### Phase 4 — Coding and System Design

Status: **Partially implemented; hardening pending**

- [x] DSA track, curated JS exercises, hint reveal, draft saving and code-aware review.
- [x] Structured System Design answer canvas.
- [x] Add a bounded architecture diagram editor with draggable components, directed connections and annotations.
- [x] Persist diagram data with the submitted answer, include its structured data in evaluation, show it in review and export SVG.
- [x] Add eight evidence-backed architecture rubric scores; show an honest unavailable state when AI evaluation falls back.
- [ ] Replace browser public-example execution with a configurable, isolated execution provider; disable execution and explain why when no safe provider is configured.
- [ ] Add TypeScript/Python/Java/C++/SQL where the provider supports them, hidden tests, limits and actual metrics.
- [ ] Expand the canvas into richer whiteboard tools (freeform annotations, grouping and layout controls).

### Phase 5 — Coach, roadmap, readiness and question library

Status: Planned

- [ ] Add opt-in history use, coach conversations/messages and deletion controls.
- [ ] Add roadmap generation, task completion and performance-aware adjustment.
- [ ] Add readiness using observable data with an explicit coverage/confidence explanation.
- [ ] Add deduplicated searchable questions, bookmarks/notes and spaced repetition.

### Phase 6 — Reports, analytics and engagement

Status: Planned

- [ ] Generate accessible PDF scorecards while retaining text export.
- [ ] Add private-by-default, revocable, expiring report share links.
- [ ] Add date-range analytics, topic mastery and mode/difficulty comparisons based on real records.
- [ ] Add anti-farming XP, goals and achievements; keep leaderboard opt-in.

### Phase 7 — Production readiness and documentation

Status: Planned

- [ ] Complete unit/integration/E2E test coverage, including ownership and failure paths.
- [ ] Add API documentation, Docker/CI, usage quotas, provider cost logging and retry/circuit-breaker behavior.
- [ ] Add monitoring/backup/deployment runbooks and final security review.
- [ ] Verify all visible controls work or show a clear unavailable state.
- [x] Apply compatible client dependency security updates; client `npm audit` now reports zero vulnerabilities.
- [ ] Resolve the remaining moderate server advisories. npm's suggested forced fix downgrades Sequelize/CLI major versions, so it was not applied without a dedicated compatibility migration.
- [ ] Publish a completion report with tests, known limitations and external credentials required.

## Required optional integrations

- Groq remains the default AI provider and its key must stay server-side.
- Trusted multi-language code execution requires a separately configured isolated judge/container service. Without it, code execution must be disabled.
- Resume extraction may use maintained PDF/DOCX parsers locally; do not upload a resume to a third party without clear user choice.
- Voice uses browser capabilities by default. Any remote transcription/TTS is optional and must be documented with data/cost implications.
- No paid queue, Redis or subscription provider is required for the core application.
