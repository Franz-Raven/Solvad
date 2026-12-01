<p align="center">
  <img src="web/public/solvad_logo.png" alt="Solvad logo" width="120" />
</p>

<h1 align="center">Solvad</h1>

<p align="center">
  <strong>Real industry problems, solved by university capstone teams.</strong>
</p>

<p align="center">
  <img alt="Next.js" src="https://img.shields.io/badge/Next.js-16-black?logo=next.js" />
  <img alt="React" src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black" />
  <img alt="Spring Boot" src="https://img.shields.io/badge/Spring_Boot-4-6DB33F?logo=springboot&logoColor=white" />
  <img alt="Java" src="https://img.shields.io/badge/Java-17-ED8B00?logo=openjdk&logoColor=white" />
  <img alt="PostgreSQL" src="https://img.shields.io/badge/PostgreSQL-pgvector-4169E1?logo=postgresql&logoColor=white" />
</p>

---

## About

Companies have operational and technical problems they never get to. Students spend their final year
inventing capstone topics that nobody needs. **Solvad connects the two.**

Industry partners (**Seekers**) post a problem in their own words. Solvad's AI turns it into a clear,
standardized specification, decides whether it is one capstone project or several, and routes each
part to the academic program that fits the work. Students (**Solvers**) get recommendations that match
their course and skills, propose to take on a sub-problem, and work on it through to a reviewed
solution.

## How it works

```mermaid
flowchart LR
    A[Seeker submits a problem] --> B[AI structures the specification<br/>and splits it into sub-problems]
    B --> C[Seeker reviews, edits and publishes]
    C --> D[Solvers get matched by<br/>course and skills]
    D --> E[Solver submits a proposal]
    E --> F[Seeker approves]
    F --> G[Solver works in the workspace<br/>and submits for review]
    G --> H[Seeker approves or rejects<br/>the solution]
```

## Features

### For Seekers (industry partners)
- **AI-assisted problem submission.** Describe the problem, objectives and constraints, attach
  reference files, and Solvad produces a refined specification with sub-problems, target programs
  and UN Sustainable Development Goal (SDG) tags. Everything stays editable before publishing.
- **Manual fallback.** If the AI service is unavailable, the seeker can retry or continue and define
  the sub-problems themselves.
- **Downloadable specification.** Every published problem gets a generated PDF specification.
- **Proposal and solution review.** Approve or reject solver proposals, then review submitted
  solutions.
- **Dashboard.** Track posted problems by status, with search and filters.

### For Solvers (students)
- **Personalized recommendations.** Problems are ranked by a match score that weighs the
  solver's skills (70%) and degree program (30%).
- **Explore and search.** Browse every open problem with search and tag filters.
- **Proposals.** Propose to take on a specific sub-problem.
- **Workspace.** Work on an active solution attempt and submit it for the seeker's review.
- **History and merit.** See past attempts, solutions completed and completion rate.

### For Admins
- **Platform analytics.** Users, problems, activity and SDG distribution at a glance.
- **Industry onboarding.** Create Seeker accounts for partner organizations.

### Across the platform
- **Real-time notifications** over WebSockets for proposals, reviews and status changes.
- **Google sign-in** alongside email and password.
- **Guided tutorials** for first-time Seekers and Solvers.
- **Markdown editing** for long-form problem and solution text.

## The AI pipeline

### 1. Scope generation with a quality reviewer

When a Seeker submits a problem, Solvad does not take the first AI answer as final:

1. **Gemini** (`gemini-2.5-flash`) reads the problem and any attachments. It writes the refined
   specification, decides the `scopeType` and generates the sub-problems:
   - `SINGULAR`: one capstone team can deliver it, so it has exactly 1 sub-problem.
   - `SYSTEMIC`: it needs several disciplines or teams, so it has 2–3 sub-problems.
2. **Claude** (`claude-sonnet-5-5`) grades the result out of 100 against a fixed rubric:

   | Criterion | Points |
   |---|---|
   | Fidelity to the seeker's problem | 20 |
   | Clarity | 20 |
   | Scope decision | 20 |
   | Sub-problem quality | 20 |
   | Program routing | 10 |
   | SDG alignment | 10 |

3. If the score is below the threshold (default **85**), Gemini revises its answer using Claude's
   feedback, up to 2 more times. The Seeker receives the highest-scoring attempt.

Both models follow the same written **scope rules**, so the generator and the reviewer agree on what
a valid split is. Scores are kept out of the UI. They appear in the backend logs
(`[ScopeJudge] ...` lines) and in the `evaluation` field of the API response.

### 2. Similarity detection
Each published problem is converted to a vector embedding (`bge-small-en-v1.5` on Cloudflare Workers
AI) and stored in PostgreSQL with **pgvector**. That makes it possible to find past problems similar
to a new one.

### 3. Gap analysis
For a new problem and a similar historical one, Gemini produces a gap analysis report. It covers the
feature differences, technical deviations and unique contributions, and recommends whether the new
problem is different enough to stand on its own.

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, shadcn/ui, Recharts, Chart.js |
| Backend | Spring Boot 4, Java 17, Spring Security (JWT), Spring Data JPA, WebSocket (STOMP) |
| Database | PostgreSQL on Supabase, with the pgvector extension |
| AI | Google Gemini (generation), Anthropic Claude (quality review), Cloudflare Workers AI (embeddings) |
| Files and email | Cloudinary (file storage), Apache PDFBox (PDF generation), Gmail API (email) |

## Project structure

```text
Solvad/
├── backend/                     Spring Boot REST API
│   └── src/main/java/com/solvad/backend/
│       ├── ai/                  Gemini generation and the Claude quality reviewer
│       ├── auth/  security/     Email/password and Google sign-in, JWT
│       ├── problem/             Problems and everything attached to them
│       │   ├── scope/           AI scope generation and review loop
│       │   ├── similarity/      Embeddings, vector search, matchmaking
│       │   ├── GapAnalysis/     AI gap analysis reports
│       │   ├── claim/           Solver proposals
│       │   └── solution_attempt/  Workspace attempts and reviews
│       ├── notification/        Real-time notifications
│       ├── admin/  dashboard/   Admin and role dashboards
│       └── merit/               Solver performance metrics
└── web/                         Next.js frontend
    └── app/
        ├── (public)/            Landing, login, register, tutorial
        └── (authed)/            Seeker, Solver, Admin and profile pages
```

## Getting started

### Prerequisites
- **Java 17** or newer
- **Node.js 20.9** or newer
- A **PostgreSQL** database with the `pgvector` extension enabled (Supabase works out of the box)
- API keys for Gemini, Cloudflare Workers AI and Cloudinary. An Anthropic API key is optional.

### 1. Backend

```bash
cd backend
cp .env.example .env        # then fill in the values (see the table below)
./mvnw spring-boot:run      # on Windows: mvnw.cmd spring-boot:run
```

The API runs on `http://localhost:8080`. The backend reads `backend/.env` automatically.

The database schema is not created automatically (`ddl-auto=none`). Manual migrations are in
`backend/src/main/resources/db/manual-migrations/`.

### 2. Frontend

```bash
cd web
npm install
npm run dev
```

Create `web/.env.local` first (see below). The app runs on `http://localhost:3000`.

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Purpose |
|---|---|---|
| `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` | Yes | PostgreSQL connection |
| `JWT_SECRET` | Yes | Signs authentication tokens |
| `SUPABASE_URL`, `SUPABASE_KEY` | Yes | Supabase project |
| `GEMINI_KEY` | Yes | Scope generation and gap analysis |
| `CF_ACCOUNT_ID`, `CF_TOKEN` | Yes | Cloudflare Workers AI embeddings |
| `CLOUDINARY_URL` | Yes | File and PDF storage |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `GOOGLE_REFRESH_TOKEN` | For Google sign-in and email | Google OAuth and the Gmail API |
| `GMAIL_USERNAME`, `GMAIL_PASSWORD` | For email | Sender account |
| `ANTHROPIC_KEY` | No | Turns on the Claude quality reviewer. Leave blank to skip the review. |
| `ANTHROPIC_MODEL` | No | Reviewer model. Default `claude-sonnet-5-5`. |
| `SCOPING_JUDGE_THRESHOLD` | No | Score that skips a revision. Default `85`. |
| `SCOPING_JUDGE_MAX_REDOS` | No | Maximum revisions after the first attempt. Default `2`. |
| `HTTP_CONNECT_TIMEOUT_MS`, `HTTP_READ_TIMEOUT_MS` | No | Timeouts for outbound AI calls. Defaults `10000` and `90000`. |
| `PORT` | No | API port. Default `8080`. |

### Frontend (`web/.env.local`)

| Variable | Required | Purpose |
|---|---|---|
| `NEXT_PUBLIC_API_URL` | No | Backend URL. Default `http://localhost:8080`. |
| `NEXT_PUBLIC_WS_URL` | No | WebSocket URL for real-time notifications |
| `NEXT_PUBLIC_GOOGLE_CLIENT_ID` | For Google sign-in | Google OAuth client ID |

## The team

Solvad was built by students of the **College of Computer Studies, Cebu Institute of Technology –
University**, Cebu City, Philippines.

| Name | Email |
|---|---|
| Franz Raven R. Sanchez | franzravensanchez@gmail.com |
| John Aaron L. Canadilla | johnaaroncanadilla@gmail.com |
| Kean Maverick W. Saligue | keanmaverickaaligue@gmail.com |
| Shinely Marie R. Embalsado | shine.embalsado24@gmail.com |
| Michaela Ma. Alexa D. Estrera | michaela.destrera@gmail.com |
