# AGENTS.md — Bica & Conversa

Guidance for coding agents (Codex, Antigravity, etc.) making changes to **Bica & Conversa**, a 2-month (60-day / 8-week) European Portuguese (PT-PT) learning web app built for Spanish speakers adapting from Brazilian Portuguese (PT-BR).

## Stack & Commands

- **Frontend:** React 19, TypeScript, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), `lucide-react`.
- **Server:** Express 4 in `server.js` serving static `dist/` and `dist/audio/*.mp3` on `process.env.PORT || 8080`.
- **Auth & Persistence:** Firebase Web SDK v11 (`src/firebase.ts`) using Google Sign-In (`signInWithPopup` only — never `signInWithRedirect`) and a named Firestore Enterprise database (`fala-pt-7dias-db` in `firebase-applet-config.json`).
- **Audio:** 178 pre-generated native neural MP3s in `public/audio/` (`pt-PT-DuarteNeural`, `pt-PT-RaquelNeural`, plus `pt-BR-AntonioNeural` for A/B Brazil vs Portugal comparisons). Never fall back to browser Web Speech TTS.

```bash
# Install dependencies (npm or bun)
npm install        # or: bun install

# Local dev server
npm run dev

# Typecheck + production build (copies public/audio -> dist/audio)
npm run build

# Server syntax check
node --check server.js

# Lint Firestore security rules
npm run lint:rules
```

## Architecture Map

- `src/data/courseData.json` — Single source of truth for the 8-week / 60-day curriculum (`weeks`, `days`, `pronunciationPairs`, `dialogueScenarios`, `culturalGems`).
- `scripts/build_60_day_curriculum.py` — Script that builds/updates `courseData.json`.
- `scripts/generate_audio.py` — Async `edge-tts` generator reading `src/data/courseData.json` and writing missing `.mp3` files into `public/audio/`.
- `src/utils/audioEngine.ts` — Shared HTML5 audio controller supporting `1.0x` and `0.76x` pitch-preserved playback, independent slow state keys, and error reporting.
- `src/utils/wiktionaryApi.ts` — Browser-side English Wiktionary MediaWiki Action API client (`en.wiktionary.org/w/api.php?...&origin=*`, CORS-enabled) with session cache, `#Portuguese` section parser, Portugal-first IPA & Wikimedia Commons `.mp3` sorting, enclitic/compound resolution (`pequeno-almoço`, `desenrasca-se`, `diga-me`, `vê-los`, `Sr.`), homograph case handling (`Dão`/`dão`, `Porto`/`porto`), and strict DOM XSS sanitization.
- `src/components/WiktionaryDrawer.tsx` — Lazy-loaded Notion Side-Peek drawer (`Resumen` + `Artículo PT completo` tabs, `← Volver` history stack, manual search, `+ Guardar en Mi cuaderno`).
- `src/components/PortugueseText.tsx` — Tokenizes Portuguese sentences and makes content words clickable to open `WiktionaryDrawer` via `WiktionaryLookupProvider`.
- `src/components/CourseRoadmapView.tsx` — 2-month (60-day / 8-week) roadmap with progress counters, filters, and recommended next-session jump.
- `src/components/DayCourseView.tsx` — Individual day micro-lesson (10–15 min), active-recall `Ocultar español` toggle, audio, Shadowing microphone recorder, and quick quiz.
- `src/components/PronunciationLabView.tsx` — PT-BR vs PT-PT comparator (3 real neural clips per rule + phonetic highlights + Shadowing) and shuffled Blind Ear Quiz.
- `src/components/DialogueSimulatorView.tsx` — 4 interactive Lisbon/Tondela/Aveiro conversation scenarios.
- `src/components/CulturalArsenalView.tsx` — Filterable cultural & idioms guide.
- `src/components/PhrasebookView.tsx` — Personal phrasebook, active flashcards (`Space`, `←`, `→`, `R`, `M`), custom notes, and dialogue history.
- `src/context/CourseContext.tsx` — Firebase Auth state and `onAuthStateChanged`-gated Firestore listeners (`lessonProgress`, `savedPhrases`, `dialogueAttempts`).

## Design Contract (Strict — Keep It Non-AI-Looking)

This app follows a clean **Notion Workspace** aesthetic:
- Pure white reading canvas (`#FFFFFF`), fixed warm-gray left sidebar (`#F7F6F3`, `border-[#EBEAE6]`), warm charcoal ink (`#37352F` body, `#1A1A1A` titles), muted gray metadata (`#787774` / `#9B9A97`).
- Flat hairline dividers (`1px solid #E9E9E7`), subtle callouts (`#F7F6F3`), and `6px` rectangular buttons (`btn-primary`, `btn-secondary`, `btn-ghost`).
- **Do NOT add:** colored hero banners, gradients, pill-shaped primary buttons, heavy drop shadows, emojis in UI controls/headings, or nested card-inside-card grids.
- **Keep tech-stack callouts out of user-facing copy.**

## Firestore & Security Rules Contract

- Every Firestore read/listener must stay gated inside `onAuthStateChanged` with `where('ownerId', '==', currentUser.uid)`.
- Keep document payloads strictly aligned with `firebase-blueprint.json` and `firestore.rules`:
  - `lessonProgress/{uid}_day{1..60}`: `ownerId`, `dayNumber` (int 1..60), `completed`, `quizScore` (0..100), `completedDrills` (<=30 unique), `updatedAt`.
  - `savedPhrases/{uid}_{phraseKey}`: ASCII-safe `phraseKey` (max 100), `ptPt` (<=240), `esMeaning` (<=240), `category` (<=60), `mastery` (`learning` | `mastered`), optional `pronunciationTip` (<=300), `audioId` (<=120), `personalNote` (<=400), `createdAt`, `updatedAt`.
  - `dialogueAttempts/{uid}_{scenarioId}_{ts}`: immutable log (`allow update: if false`), `score` (0..100), `perfectTurns <= totalTurns`.
- Never weaken `firestore.rules` (`allow read: if true` or unauthenticated writes). Run `npm run lint:rules` after any rules edit.

## Verification Checklist Before Opening a PR

1. `npm run build` exits 0 with **zero TypeScript errors** and **no >500 kB chunk warnings**.
2. `node --check server.js` exits 0.
3. If `src/data/courseData.json` adds new `audioId`s, run `python3 scripts/generate_audio.py` and confirm every `audioId` has a corresponding `public/audio/<id>.mp3` (> 1 KB).
4. If `firestore.rules` changes, run `npm run lint:rules`.
