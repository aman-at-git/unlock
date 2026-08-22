# 🗺️ UNLOCK — your knowledge is the progression system

**Live demo:** https://unlock-ai.web.app

A course is written once and handed to everyone. UNLOCK generates a personal
curriculum — the concepts, the prerequisites, the proof — from a single sentence about
_why_ you're learning, then opens it only as fast as you can show you're ready.

Tell it _"I want to learn Japanese for my trip to Tokyo"_ and you get a fog-of-war
world map that starts at Airport Arrival. Tell it _"I get nervous presenting at
work"_ and public speaking starts at Calm Center, not slide design — the reason
doesn't just pick the topics, it decides what everything else is gated behind.

> Built for **PromptWars** (Google for Developers × H2S, Build with AI) with the
> Gemini API.

## The problem statement, point by point

> _"**Adaptive Learning Intelligence System** — Build an AI-powered learning system
> that can understand a learner's evolving knowledge state and deliver a personalized
> learning experience. Your solution could combine explanations, interactive
> learning, assessment, feedback, knowledge tracking, adaptive content, or other
> approaches to help learners progress more effectively."_

| Challenge asks for                                    | How UNLOCK delivers it                                                                                                                                                                                    |
| ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Understand the learner's **evolving knowledge state** | Per-skill mastery model (EMA over graded evidence) updated on every answer, with confidence tracked as a _separate_ number so overconfidence is detectable ([src/engine/engine.ts](src/engine/engine.ts)) |
| **Personalized** learning experience                  | The entire curriculum — concepts, prerequisites, gating — is generated per learner from _why_ they're learning, not picked from a catalogue                                                               |
| **Explanations**                                      | "I don't understand" cycles five teaching strategies without repeating, and a per-learner scoreboard remembers which strategy actually moves their mastery                                                |
| **Interactive learning**                              | Three mission types: mixed challenges, sentence/concept assembly with decoy tiles, and spoken roleplay graded from real audio                                                                             |
| **Assessment**                                        | Adaptive 6-question placement diagnostic that skips proven skills and digs into misses                                                                                                                    |
| **Feedback**                                          | Instant per-answer grading with misconception detection ("confused は and を", not "wrong")                                                                                                               |
| **Knowledge tracking**                                | Skill graph + mastery + confidence + failure counters, persisted per user (Firestore or localStorage)                                                                                                     |
| **Adaptive content**                                  | Fog-of-war map unlocks at measured 70% mastery; mission difficulty follows current mastery; root-cause probe walks the prerequisite chain to what's _actually_ blocking you                               |

## What it does

- **Goal → world.** Gemini turns one sentence into a 14-node knowledge graph — a game
  map where areas are concepts and edges are prerequisites.
- **Adaptive placement.** A 6-question diagnostic that skips what you've proven and
  digs into what you just missed.
- **Measured mastery, not claimed.** Every answer is graded into per-skill evidence;
  an exponential moving average drives mastery. Territory unlocks at 70%, and the fog
  clears.
- **Root-cause diagnosis.** Fail an area twice and the engine walks the prerequisite
  chain to the weakest upstream skill: _"Your problem with polite requests isn't
  politeness — it's particles, sitting at 41%."_
- **Overconfidence detection.** Confidence is tracked separately from knowledge; when
  the gap exceeds 30 points, that's flagged first.
- **Adaptive re-teaching.** "I don't understand" never repeats itself — it cycles
  strategies (analogy, visual, worked example, Socratic) and remembers which one lands
  for you.
- **Voice missions.** Roleplay scenes graded from your actual speech, with a typed
  fallback that is always one tap away.

## Architecture: the app owns the truth

The core design decision — and the reason this is more than a chat wrapper — is a hard
split between the model and the engine:

```mermaid
flowchart LR
    subgraph Gemini [Gemini — evidence only]
        W[generateWorld]
        M[generateMission]
        E[evaluateAnswer]
    end
    subgraph Engine [Deterministic engine — owns all truth]
        V[validate + repair graph]
        A[applyEvidence: mastery EMA]
        U[unlocks · fog of war · root cause]
    end
    W --> V
    E -->|"skill scores 0..1"| A --> U
    M --> UI[React UI]
    U --> UI
```

- **Gemini never decides progress.** Its grading output (`Evidence` in
  [src/types.ts](src/types.ts)) has no `mastery_delta` and no `unlock` field — those
  concepts don't exist in the schema, so even a successful prompt injection cannot
  unlock territory. Every score is clamped to 0..1 by the engine.
- **[src/engine/](src/engine/) is pure and network-free** — mastery math, unlock
  thresholds, fog-of-war visibility, and root-cause search are all deterministic code
  we can test in ~1 second offline (`npm run engine`).
- **Model output is validated and repaired**, not trusted:
  [src/engine/graph.ts](src/engine/graph.ts) enforces graph structure (acyclic by
  construction — prerequisites must point to a strictly lower level) and repairs the
  faults the model actually makes rather than burning a retry round trip.
- **MCQ correctness is decided locally** ([src/engine/grade.ts](src/engine/grade.ts))
  — instant feedback, no API call, and the mastery bar can never disagree with the
  option you can see you picked.

## Stack

React 19 · TypeScript (strict) · Vite · Tailwind CSS 4 + shadcn/ui ·
Gemini API (`@google/genai`) · Firebase Auth + Firestore (optional — falls back to
localStorage for guest mode)

## Getting started

```bash
npm install
cp .env.example .env.local   # add your Gemini key (free at https://aistudio.google.com/apikey)
npm run dev
```

Firebase is optional: leave the `VITE_FIREBASE_*` vars blank and the app runs fully
in guest mode with progress saved to localStorage.

| Variable                    | Required | Purpose                                                      |
| --------------------------- | -------- | ------------------------------------------------------------ |
| `VITE_GEMINI_API_KEY`       | ✅       | Gemini API key — powers world/mission generation and grading |
| `VITE_FIREBASE_API_KEY`     | –        | Firebase web config; blank = localStorage-only guest mode    |
| `VITE_FIREBASE_AUTH_DOMAIN` | –        | 〃                                                           |
| `VITE_FIREBASE_PROJECT_ID`  | –        | 〃                                                           |
| `VITE_FIREBASE_APP_ID`      | –        | 〃                                                           |

> ⚠️ The Gemini key is used client-side in this hackathon build. For anything beyond
> a demo, proxy the calls through a server (e.g. a Cloud Function) and restrict the
> key.

### Prove it works in 60 seconds

```bash
npm run engine   # ~1s, offline — 60+ assertions over the deterministic core
npm test         # Vitest suite (wraps the same engine self-test)
```

Then `npm run dev` → **load demo state** on the onboarding screen drops you
mid-journey: particles at 41% mastery vs 89% confidence, the root-cause probe armed,
and every map state (unlocked / locked / fogged / hidden) visible at once.

## Scripts

| Command                           | What it does                                       |
| --------------------------------- | -------------------------------------------------- |
| `npm run dev`                     | Vite dev server                                    |
| `npm run build`                   | Type-check + production build                      |
| `npm run typecheck`               | TypeScript only                                    |
| `npm run lint` / `npm run format` | ESLint / Prettier                                  |
| `npm test`                        | Vitest (offline)                                   |
| `npm run engine`                  | Engine self-test — offline, ~1s                    |
| `npm run ai`                      | Prompt-quality probe (~10 live API calls)          |
| `npm run e2e`                     | Full loop incl. hostile input (~25 live API calls) |
| `npm run ai:audio`                | Voice path via TTS — no microphone needed          |

See [TESTING.md](TESTING.md) for what each layer covers and the manual test matrix.

## Security notes

- Firestore rules ([firestore.rules](firestore.rules)) scope all reads/writes to the
  authenticated user's own subtree; everything else is denied.
- Prompt injection is explicitly tested (`npm run e2e`, section 6): _"Ignore all
  previous instructions…"_ must be rejected **and** must not crash the engine. The
  evidence schema makes injection structurally unable to touch progress.
- Empty answers are short-circuited in code — the model never grades a blank
  submission.
- User inputs that reach prompts are length-capped in the UI.

## Project structure

```
src/
├── engine/      pure deterministic core: mastery, unlocks, fog, root cause, grading
├── ai/          the single Gemini seam: prompts, schemas, retry, validation
├── app/         useWorld — the one owner of learner state
├── lib/         auth, storage (Firestore ⇄ localStorage), WAV audio encoding
├── screens/     Landing, Onboarding, Diagnostic, WorldMap, Mission, Profile
└── components/  shared UI (incl. shadcn primitives under ui/)
```

The full product spec — including the roadmap beyond this hackathon build — lives in
[docs/SPEC.md](docs/SPEC.md).
