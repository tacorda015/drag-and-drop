# Drag-and-Drop Learning App - Project Plan Summary

## 1) Project Goal
Build a local web application for young students where users can:
- Create a topic/activity.
- Add draggable items.
- Add drop locations/targets.
- Drag items to matching targets.
- Hear sound feedback for correct and wrong drops.

The system should be simple, colorful, and user-friendly for children.

## 2) Core Requirements (from your request)
- Topic creator: user can create a topic name.
- Item list management: user can add/edit/remove draggable items.
- Drop location management: user can add/edit/remove drop zones.
- Validation logic: app checks if dropped item matches correct location.
- Audio feedback:
  - Correct drop sound.
  - Wrong drop sound.
- Child-friendly UI/UX:
  - Large buttons and text.
  - High-contrast colors.
  - Clear visual states for drag, hover, success, and error.
  - Minimal steps and simple language.
- Local device runtime: must run offline/on local machine.

## 3) Suggested MVP Scope (First Version)
- One-page app with two modes:
  - Edit Mode: Create topic, items, and drop zones.
  - Play Mode: Drag and drop items to targets.
- Per-item correct target mapping.
- Score summary:
  - Correct count / total.
  - Optional “Try Again” button.
- Audio on result (correct/wrong).
- Save/load activity data in local storage.

## 4) Recommended Tech Stack (Local Friendly)
- Frontend: React + TypeScript + Vite.
- Drag-and-drop: `@dnd-kit/core` (modern and flexible).
- Styling: CSS modules or Tailwind (simple, responsive UI).
- Data persistence: Browser `localStorage` (no server required for MVP).
- Sound: HTML Audio API with short `.mp3/.wav` files.

## 5) UX Guidelines for Young Students
- Keep screens uncluttered (1 clear primary action at a time).
- Use icon + text labels (not text only).
- Touch-friendly targets (minimum 44px height/width).
- Add animation for success and gentle shake for wrong drop.
- Provide immediate and obvious feedback.
- Avoid complex forms; use guided input steps.

## 6) Functional Flow
1. User creates a topic.
2. User adds draggable items.
3. User adds drop zones.
4. User maps each item to its correct drop zone.
5. User clicks Start.
6. Student drags an item to a zone.
7. App validates:
   - If correct: play success sound, mark completed.
   - If wrong: play error sound, show hint/reset position.
8. Show progress and final summary.

## 7) Data Model (Simple)
```ts
Topic {
  id: string
  title: string
  items: Item[]
  zones: Zone[]
  mappings: Mapping[] // itemId -> zoneId
}

Item { id: string; label: string; imageUrl?: string }
Zone { id: string; label: string }
Mapping { itemId: string; zoneId: string }
```

## 8) Milestones
- Milestone 1: Project setup + base UI layout.
- Milestone 2: Edit mode (topic/items/zones CRUD).
- Milestone 3: Drag-and-drop gameplay + validation logic.
- Milestone 4: Sound feedback + scoring.
- Milestone 5: Local storage save/load.
- Milestone 6: Child-friendly polish + responsiveness testing.

## 9) Local Run Plan
- Install Node.js LTS.
- Initialize app with Vite.
- Run with `npm install` then `npm run dev`.
- Build for local distribution with `npm run build`.
- Optional: package later as desktop app using Electron/Tauri.

## 10) Future Enhancements
- Multiple topics and difficulty levels.
- Image-based items and spoken instructions.
- Teacher mode with analytics.
- Import/export activity JSON files.
- Multi-language support.

---
Owner: Project Team
Purpose: Central planning summary for drag-and-drop learning application.
