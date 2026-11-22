# Zokila Desktop Prototype

This is the Electron desktop prototype for **走起啦 · Zokila**, with a React + TypeScript renderer. Its active screen now uses travel language throughout: trip overview, daily itinerary, review notes, sources, and a local trip request form. The active product direction is a consumer travel and mobility assistant; see `../../PRODUCT_CONTEXT.md` and `../../docs/decisions/0004-consumer-travel-direction.md`.

The current visual direction is inspired by the macOS Apple Music playlist layout: a library sidebar, spacious trip cover/header, itinerary rows, and a floating assistant area. The global accent is Manchester City sky blue. All artwork and styling in the app are authored for this product; the Apple Design Resources kit is not embedded.

## Develop and run

From the Pi repository root:

```sh
npm install --workspace=apps/zokila-desktop --ignore-scripts
node node_modules/electron/install.js
npm run dev --workspace=apps/zokila-desktop
```

The Vite server opens the React renderer at `http://127.0.0.1:5173/`. To launch the Electron desktop shell, build the renderer first, then start Electron:

```sh
npm run typecheck --workspace=apps/zokila-desktop
npm run build --workspace=apps/zokila-desktop
npm run start --workspace=apps/zokila-desktop
```

The Electron install step downloads and verifies the platform runtime after npm lifecycle scripts were skipped. The package-lock pins all direct dependencies.

The active renderer entry point is `index.html`, which mounts React from `src/main.tsx`. The previous static prototype files `legacy-market-research.html`, `legacy-market-research.js`, and `legacy-styles.css` remain as historical references and are not loaded by the Electron app. The current UI uses local demonstration content; it does not call a model, browse the web, persist travel tasks, or invoke the Pi SDK.

## Current UI slice

- Read-only travel itinerary with kind, evidence status, source date, user-confirmed marker, and four separate review-note lists, all from local demo data.
- A trip request form collects destination, dates, party size, pace, optional budget, interests, and constraints into `TripRequest`. Submitting keeps the input only in the current page and shows an honest empty itinerary state.
- Sidebar navigation jumps to real sections. The assistant area states that Pi Agent is not connected and offers only the working trip form.
- macOS traffic-light and Windows minimize/maximize/close controls use a narrow preload API; Electron renderer has no Node integration, with context isolation and sandboxing enabled.
