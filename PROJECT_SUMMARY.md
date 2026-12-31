# Interview Studio — project overview

## Product

Interview Studio gives candidates a private place to rehearse realistic interview rounds. It focuses on deliberate practice: configure a role and context, answer one prompt at a time, then get an actionable scorecard and a record of progress.

## Main journeys

- **Home:** product introduction and a direct path to start.
- **Sign in / register:** email and password, with Google OAuth when server credentials are configured.
- **Overview:** completed-round metrics, recent score trend, resume action, and recent sessions.
- **New session:** custom job role, difficulty, Technical/Behavioural/Mixed, DSA Coding, or System Design mode, plus company, focus area, and job description.
- **Live round:** conversational prompts adapt to prior answers; DSA rounds include a JavaScript workspace, public sample runner, progressive hints, and code rubric; System Design rounds include a structured design canvas. Drafts and submitted progress persist.
- **Coaching loop:** question-level scorecard, recurring weak-topic insights, practice streak, and one-click focused retries.
- **Sessions:** searchable/filterable archive with resume and feedback links.
- **Insights:** average, recent best, score distribution, trend, and practice-role mix.
- **Profile:** name, target role, and experience level.

## System

- React 19, Vite, Tailwind CSS, React Router, Axios
- Express, Sequelize 6, MySQL 8+ (or TiDB Cloud)
- JWT + bcrypt authentication; Passport Google OAuth is optional
- Groq chat completions with a deterministic fallback for unavailable credentials or provider errors

## Data and compatibility

`users` and `interview_sessions` are managed by Sequelize migrations. Interview transcripts, answers, and scorecards are JSON columns. The one-time `server/scripts/import-mongodb.js` command can copy existing MongoDB users and sessions into an empty MySQL schema while remapping user IDs. The API itself has no MongoDB runtime connection.

For setup, commands, environment variables, routes, and deployment configuration, use [README.md](README.md).
