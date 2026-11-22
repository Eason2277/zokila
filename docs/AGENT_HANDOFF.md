# Agent Handoff — Zokila Desktop Travel Prototype

- Updated: 2026-11-21
- Project root: this repository
- Branch: `main`
- Current phase: active desktop UI converted from market research to travel; local demo only

## Objective and acceptance

Build **走起啦 · Zokila**, a consumer travel and mobility assistant on Pi. The first workflow is a short-trip plan driven by dates, budget, interests, pace, companions, and constraints. The product name and travel direction are confirmed; the first user segment and trip type remain hypotheses. See `PRODUCT_CONTEXT.md`, `docs/product/MVP_PRD.md`, and decisions 0004–0006.

This UI slice is complete when every active desktop entry point speaks about travel, the trip request form creates a `TripRequest` without pretending to generate a plan, the demo itinerary displays evidence and open issues, and the renderer keeps its Electron security boundary.

## Current implementation

- `apps/zokila-desktop/src/trip-request.ts` defines user input; `itinerary.ts` defines the separate Agent output shape. Both contain JSON-serializable data.
- `demo-trip.ts` contains a two-day Hangzhou sample. Its `example.com` source URLs and all travel details are placeholders, not verified facts.
- `App.tsx` now shows a travel sidebar, trip cover, input summary, daily itinerary, four review-note categories, source list, and a bottom assistant placeholder. Sidebar navigation scrolls to real sections. Window controls still call the narrow preload API.
- The trip form collects destination, dates, party size, pace, optional CNY budget, interests, and constraints. It validates date order and positive budget, creates a `TripRequest`, and holds it only in React state. Submitting hides the demo itinerary and shows an explicit empty state. No model, network lookup, or persistence occurs.
- `ItineraryView.tsx` shows each stop's time, kind, evidence status, location, estimate, source name and retrieval date, and `userConfirmed` marker. `App.tsx` shows assumptions, open questions, warnings, and budget notes separately.
- `desktop.css` retains the dark, sky-blue visual shell and adds travel-specific layout. Buttons do not move, scale, or bounce on hover. Historical `legacy-market-research.*` files are not loaded by the active app and were not deleted.

## Key decisions and boundaries

- `TripRequest` and `ItineraryDraft` remain separate. A locally saved request is not an Agent-generated draft; `draft === null` drives the empty state.
- Editing trip conditions explicitly hides the sample itinerary. The form warns that previously confirmed demo stops are not carried into the new conditions; no replanning exists yet.
- `stop.status` is authoritative for sourced/unverified/inferred. A non-empty `sources` array alone does not imply verification. Demo URLs are displayed as text, never clickable.
- The assistant area is a disabled capability notice with a working path to the trip form. It does not accept messages or claim to call Pi.
- Location, dates, party size, and preferences remain in page memory only. Before connecting model or search services, define the data path, permission, and retention behavior.
- The Electron main process/preload boundary, sandbox, context isolation, CSP, and navigation restrictions were not changed by this UI conversion.

## Verification

- `npm run typecheck --workspace=apps/zokila-desktop` passes after the UI conversion.
- `npm run check` ran after the conversion. Biome, pinned dependencies, runtime dependencies, import checks, entry graphs, and install-lock checks passed. Root TypeScript then failed with cascading model-catalog errors because gitignored `packages/ai/src/providers/data/` is absent; browser smoke did not run.
- The in-app browser host was unavailable for visual inspection. A sandboxed Vite launch returned `EPERM`; an escalated launch found port 5173 already occupied by an existing Node process. The existing server returned HTTP 200 for `/` and Vite transformed `/src/App.tsx` to JavaScript with HTTP 200. Visual layout and form interaction still need a live browser or Electron check.
- `npm run build` and `npm test` were not run, per repository rules unless the user requests them.

## Working tree and next actions

- Preserve unrelated work. `apps/zokila-desktop/src/Itinerary.tsx` is an empty untracked file; do not delete it without asking the user. Do not stage it.
- This UI conversion is uncommitted unless a later status check shows otherwise. Do not commit or push without a user request; stage explicit paths only.
- Next, visually verify the travel page at desktop and narrower widths and exercise the form's valid/invalid paths. Then implement one real end-to-end planning slice: a narrow `generateItinerary(request) -> ItineraryDraft` preload operation with Pi in Electron main. Read `packages/coding-agent/docs/sdk.md` and `packages/coding-agent/examples/sdk/README.md` before doing so.
- After Pi integration, evaluate real travel sources, freshness handling, user-confirmed stop preservation, persistence, and CLI reuse. Do not invent prices, schedules, opening hours, availability, or citations.

## Working agreement

For learner-led implementation, give one small change per turn and inspect the user's work before advancing. The user explicitly asked the assistant to perform this full app conversion; that request is scoped to this change and does not replace the default teaching cadence for future feature work. Explain unfamiliar Agent and Electron decisions with concise Chinese comments.
