# First Playable Implementation Plan

> **For agentic workers:** use superpowers:executing-plans. Execution method: native, in session.

**Goal:** Five playable letter places (ב א ל ח ה) in a toy Jerusalem, live on GitHub Pages.
**Architecture:** Content is data; learning rules are pure functions with no 3D; Three.js renders GLB files built by Blender scripts; Hebrew text is an HTML layer.
**Tech Stack:** Three.js 0.188, TypeScript, Vite, Vitest, Blender 5.3.1.
**Spec:** docs/superpowers/specs/2026-12-25-letter-world-design.md

## Global Constraints
- Hebrew, RTL, feminine, full nikud; every instruction also spoken.
- Vowels in v1: kamatz, patach, shva. Words use only letters already taught.
- Never offer sound-alikes against each other in a sound question.
- No personal names from the class, no tracking, no network calls to third parties in play.
- Every third-party file is listed in ASSETS.md. Start-up download under 15 MB; 30+ fps.

## Review Focus
- Saved progress is missing, corrupt or storage is blocked: start fresh, never crash. (Task 1)
- Only one or two letters known: questions still work with fewer choices. (Task 1)
- Playing twice in one day must not count as two days. (Task 1)
- Audio blocked until first touch: start screen needs a tap. (Task 4)
- Tapping far away or on a building: she walks to the nearest free spot. (Task 3)

## Tasks
- [ ] **1. Learning rules and content** — `src/content/{letters,words}.ts`, `src/learning/{hebrew,mastery,choices,store}.ts`, tests in `tests/`.
- [ ] **2. Models** — `blender/*.py` → `public/models/*.glb`; `ASSETS.md`. Renders inspected. User sees girl and scene.
- [ ] **3. World** — `src/world/`: walking, camera, guide, colour return. Tests for walk/obstacle maths.
- [ ] **4. Activities, voice and screens** — `src/activities/`, `src/audio/`, `src/ui/`, `tools/make-voice`. Test: every spoken line has a file.
- [ ] **5. Publish** — `.github/workflows/pages.yml`: test, build, deploy on push to main; check live link.
