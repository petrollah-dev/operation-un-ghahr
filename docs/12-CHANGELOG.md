# Changelog

## 2026-12-05 — Planning pack 1.0
- Selected Balanced 3D direction.
- Defined Agent A / Claude ownership boundaries.
- Defined four-scene storyboard.
- Defined five-step rejection interaction.
- Defined 3D integration event contract.
- Defined three Claude 3D phases and acceptance criteria.
- Added project handoff and prompt pack.


## 2026-12-05 — 3D Phase 01: Environment Foundation
- Added `js/three/*` (8 modules), `css/ugh3d.css`, `tests/phase01/`.
- `index.html`: stylesheet link, `.ugh3d-layer > #three-canvas`, `<script type="module" src="js/three/index.js">`.
- Three.js 0.160.0 pinned via jsDelivr in `js/three/three-import.js`.
- Public API `window.Ugh3D` documented in docs/06.
- No changes to state machine, event bus, app.js, Persian copy, or buttons.
- Tests: real-browser fallback (WebGL off, CDN blocked) and mock-renderer wiring tests pass; **real WebGL rendering unverified**.
- Phase 03 not implemented; Phase 02 see entry below.


## 2026-12-05 — 3D Phase 02: Scene Cinematography
- Added `js/three/choreography.js` (event -> camera preset mapping, viewport reconciliation, scroll source).
- Extended `camera-director.js` (presets, tween, idempotent `play`, resize re-resolve, `settle`, transient scroll parallax); added `cinematography` and `environment.props` to `three-config.js`; `environment.js` got three hairline depth props and `setPose`.
- `Ugh3D` API 1.1.0-phase02: `goToPreset`, `getPresets`, `getCurrentPreset`, `isCameraMoving`, `getCameraState` (+ preset/moving).
- Layout review against camera moves: evidence `spread` 1.08 -> 0.92 (foreground props were off-screen). Documented in docs/06 "Phase 02 as built".
- Tests: `tests/phase02/run.py` (mock renderer; fixed four test-side problems: slow-machine rest timeouts, wrong preset in D25/M7, 1440x900 azimuth in Z1, frame-rate-dependent step limit in D18) and `director_sim.mjs` (deterministic). All pass. Real WebGL rendering still unverified; Phase 01 tests not re-run.
- No changes to state machine, event bus, app.js, Persian copy or buttons. No dependencies added. Phase 03 not started.


## 2026-12-05 — Phase 02 QA review and corrections
- Corrected the particle fragment shader's reversed `smoothstep` edges.
- Manual camera setters now clear any in-flight scroll parallax and reset the scroll baseline, preventing a stale `isMoving()` state.
- Narrowed the far depth prop (`fw: 0.22` -> `0.14`) so projection review no longer shows intrusion into the central text column.
- Updated the geometry review script to use the current evidence spread (`0.92`) and current prop width (`0.14`).
- Added deterministic choreography event/lifecycle coverage; extended director simulation with the manual-camera/scroll regression.
- Synchronized replay-event and Instagram JPG references in docs/starter files.
- Checks run in this review: director simulation PASS, choreography simulation PASS, layout projection PASS (no issues), JavaScript syntax PASS, Python test-file compilation PASS, local HTML references PASS, CSS parsing PASS. Playwright browser suite and real WebGL shader/GPU output could not be run in this environment; no claim of real-GPU verification is made.

## Cinematic polish (DOM layer)
- typewriter: `replace()` now dissolves the whole line at once (word-wave blur/lift, ~0.35 s) instead of erasing letter by letter; new `dissolve()`; punctuation pauses; `is-typing` "hot ink" glow. `erase()` kept for compatibility.
- app.js: eraseDelay 0, shorter start delay after a dissolve; version 1.1.0.
- NEW js/cinema.js + css/cinema.css: letterbox curtain (opens on load, tightens with tension, flash + anamorphic flare on forgiveness, rewind on replay), decode effect for `[data-decode]` text, soft-wipe mission line, evidence-card wipe (RTL, staggered by cinema.js) + verdict stamp, panel hit on each refusal, cursor light, magnetic buttons, press ripple, button sheen.
- index.html: `cine-on` switch in head, `.cine` layer, `data-decode` attributes, intro `--reveal-delay`.
- Reduced motion: no curtain, no clip/decode/hit; typewriter instant. Fail-safes: CSS opens the curtain after 3.5 s; cards only hidden when cinema.js sets `cine-ready`.
- Finding: `UghAnimations.ensureGsap()` is never called, so DOM reveals always use the CSS path.
