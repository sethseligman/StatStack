# Cursor Primer: StatStack Refactor (v5.15 Stable)

## 🧩 Project Overview
StatStack is a sports trivia web app. The current version (5.15) is a working, stable build that lets users guess NFL quarterbacks based on the teams they played for.

Players have **20 rounds** to select a QB for each presented NFL team. Each QB has a known career win total. The objective is to **accumulate the highest possible score** over 20 rounds. This score is submitted to a **Daily Challenge leaderboard**, allowing for competition and stat tracking.

There is **no fixed win target**. Scoring is open-ended and performance is ranked against other players.

---

## 🎯 Refactor Goal
We are modularizing the game logic to allow for:
- Future support of other challenges (e.g., defensive stats, alternate sports)
- Clean separation of game engine, state, and UI
- Scalable state management
- Future integration of user auth, stats, and replayability

This refactor must **preserve current game functionality** while isolating logic into reusable, testable modules.

---

## ✅ Source of Truth

### ✅ Use:
- `src/pages/Game.tsx` ← **current full-featured, functional game**

### ❌ Ignore:
- `src/components/Game.tsx` ← deprecated legacy version

All game logic should come from `pages/Game.tsx`.

---

## 🛠️ Architecture Goals

### 🔧 Extract Logic Into:
- `src/core/engine/` → scoring, validation, round control, etc.
- `src/utils/` → generic helpers (already partially exists)
- `src/core/auth/`, `src/core/firebase/` → future integrations

### 🔁 Maintain:
- Zustand-based stores (`/store/gameStore.ts`, `/store/leaderboardStore.ts`)
- Current modals, animation, and routing structure
- Daily Challenge and Practice Mode behavior

---

## 🔄 State Flow Summary

- Zustand manages global game state (`gameStore.ts`)
- Team sequences:
  - **Daily Mode**: fetched from Firebase via `fetchDailyChallenge`
  - **Practice Mode**: selected from hardcoded list (e.g., `TEST_TEAMS`)
- Player input is stored, validated, and scored per round
- Game ends automatically after 20 rounds

---

## 🚩 Known Refactor Failures (Post-Mortem)

- Firebase sequence loading had race conditions with auth
- Auth state wasn't awaited before game initialized
- Game logic was moved before parity was confirmed
- Missing error boundaries and state rollback
- Zustand + Firebase were not properly synchronized
- Fragmented or duplicated logic in utils, components, and data files

---

## 💡 Cursor-Specific Instructions

Please:
- Reference this file if you're unsure of project structure
- Use `pages/Game.tsx` and `store/gameStore.ts` as primary sources
- Keep all refactored logic in `/core/engine/` unless instructed otherwise
- Do not move working logic until a copy is validated

