# FORK — Career OS

**Try the work. Discover your strengths. Build a career plan that adapts to your life.**

FORK helps college students choose their first career direction without personality quizzes or inflated readiness scores. Students test realistic 7–8 minute work samples on the same campus scenario, inspect verifiable skill evidence, and pivot their weekly time or career goal while seeing exactly what carries forward, what changes, and why.

---

## Shared Scenario

> *"Students keep abandoning your college's event-registration website."*

Instead of guessing from abstract descriptions, students tackle the exact same problem from two roles:
- **Data Analyst** — Inspect a 7-day registration funnel dataset (`2,400` visits, device breakdown, channel cohorts), verify funnel math deterministically, and explain where users drop off without falling for correlation traps.
- **UX Designer** — Audit an interactive broken CampusFest signup flow (mobile & desktop preview), prioritize the highest-impact fix, and explain usability tradeoffs.

---

## Core Features

1. **Discover** — Captures interests, experience level, weekly hours, and learning budget, then recommends both career experiments with tailored signals to watch for.
2. **Career Experiments & Reflection** —
   - Browser-based Data Analyst & UX Designer work samples with structured Gemini rubric feedback (`criterion`, `evidence_quote`, `feedback`, `next_action`).
   - Instant deterministic calculation verification for the analyst task.
   - Separate post-task reflection (*"Did you enjoy this work?"*) so demonstrated performance and personal interest stay distinct.
3. **Career Map & "What if?" Planner** —
   - Displays the chosen destination, the next practical task in the center lane, and an interactive skill roadmap.
   - Live **"What if?"** controls (*"I now have 3 hours per week"*, *"I want to explore UX/Data Analyst instead"*, `Full path` vs. `Core focus`) render a side-by-side **Original vs. Revised** diff showing retained transferable evidence and saved unfinished tasks.
   - Reducing weekly availability extends schedule duration or explicitly narrows scope rather than shrinking required effort.
4. **Evidence Profile** — Tracks 10 skills with transparent labels (`Assessed in this task`, `Practised`, `Self-reported`, `Not yet evidenced`), where every skill opens the actual work and next gap behind it.
5. **Opportunities** — Curated campus demo listings and external career resources matched directly against demonstrated evidence and remaining gaps.

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Motion, Lucide Icons
- **Backend:** Express + Vite middleware (`server.ts`), file-backed state persistence (`.data/fork-state.json`)
- **AI Evaluation:** `@google/genai` (server-side Gemini structured JSON rubric evaluation)
- **Testing:** Node test runner (`tsx --test`) for deterministic funnel grading and adaptive planner rules

---

## Getting Started

### Prerequisites
- Node.js 20+
- A Gemini API key (`GEMINI_API_KEY`)

### Setup & Run

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file based on `.env.example`:
   ```env
   GEMINI_API_KEY="your_gemini_api_key"
   SESSION_SECRET="your_private_random_secret"
   ```
   Generate `SESSION_SECRET` with `node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))"`. Never commit `.env` or share this value.

3. **Start the development server (runs on port `3000`):**
   ```bash
   npm run dev
   ```

4. **Build and run in production:**
   ```bash
   npm run build
   npm start
   ```

### Deploy to Google Cloud Run

The included `Dockerfile` builds the Vite frontend and runs the Express server on Cloud Run's `PORT`.

#### Publish through Google AI Studio

1. Open [AI Studio Build mode](https://aistudio.google.com/apps).
2. Select **Add files (+) → Import from GitHub** and import `SaheelHussain/promtwars26_Saheel` from the `main` branch.
3. In the app's **Settings → Secrets**, ensure `GEMINI_API_KEY` is configured.
4. Select **Publish**, choose an eligible Starter Tier or Google Cloud project, then publish the app. AI Studio provides the public URL when deployment completes.

AI Studio may require Google Cloud billing for a paid project. Starter Tier availability and limits depend on account eligibility.

#### Deploy directly with the Google Cloud CLI

1. Install and authenticate the [Google Cloud CLI](https://cloud.google.com/sdk/docs/install), then select your Google Cloud project:
   ```bash
   gcloud auth login
   gcloud config set project YOUR_PROJECT_ID
   ```
2. Deploy from the project root (replace the region if needed):
   ```bash
   gcloud run deploy fork-career-os --source . --region asia-south1 --no-allow-unauthenticated
   ```
3. Configure an identity-aware proxy or organization identity provider in front of Cloud Run. Do not re-enable public unauthenticated access.
4. In the Cloud Run service's **Security** or **Variables & Secrets** settings, add `GEMINI_API_KEY` as a Secret Manager secret to enable Gemini-powered evaluations. Never commit the key to the repository.

The app's `.data` file is local to a Cloud Run instance and is not durable or shared across instances. Use a managed database before relying on workspace state as persistent user data.

### Deploy to Vercel

1. Import the GitHub repository into Vercel and deploy the `main` branch.
2. In **Project → Settings → Environment Variables**, add `GEMINI_API_KEY` and a stable `SESSION_SECRET`. Apply them to Production and Preview as needed.
3. Redeploy after saving environment variables. Sign in again once if you had an older session.

Vercel's `/tmp` storage is temporary and not shared between serverless instances. For durable accounts and workspaces, connect a managed database rather than relying on the local file store.

---

## Useful Scripts

- `npm run dev` — Starts Express + Vite dev server on `http://localhost:3000`
- `npm run build` — Compiles the Vite production bundle into `dist/`
- `npm start` — Serves the production build via `tsx server.ts`
- `npm run lint` — Type-checks the project with `tsc --noEmit`
- `npx tsx --test src/lib/analystCheck.test.ts src/lib/planner.test.ts` — Runs unit tests for funnel grading and planner pivot rules

---

## Project Structure

```text
├── server.ts                  # Express server & API endpoints
├── src/
│   ├── App.tsx                # Main workspace shell & state sync
│   ├── components/            # Discover, Experiments, Career Map, Evidence, Opportunities
│   ├── lib/
│   │   ├── catalog.ts         # Roles, skills, activities, dataset, opportunities
│   │   ├── analystCheck.ts    # Deterministic funnel math checker
│   │   └── planner.ts         # Adaptive 4-rule planner & side-by-side diff engine
│   └── server/
│       ├── ai.ts              # Server-side Gemini structured rubric evaluation
│       └── store.ts           # Persistent workspace state store
└── .env.example               # Environment variable template
```