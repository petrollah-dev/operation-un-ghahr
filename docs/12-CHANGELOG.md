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


## 2026-12-05 — 3D Phase 02B: Cinematic scroll-driven scrollytelling (mandatory correction of Phase 02)
- **Camera = f(scroll).** New `js/three/scroll-story.js` measures real scroll anchors ("stops") from the DOM and joins the pose of every stop with a monotone cubic spline. `camera-director.js` gained a story mode: pose = `story.sample(smoothedScrollY)` (+ breathing, ignite, `forgiven` flare). Phase 02 presets are kept: `goToPreset()` blends to the preset's story key pose and releases as soon as the visitor scrolls.
- Pose channels extended beyond az/r/y/ty: `tx tz fov roll` and mood channels `warm key fog dust ev halo dock`; `lighting.js` (`setMood`), `environment.js` (gates, floor grid, evidence frames, halo rings, phone dock), `particles.js` (`setMood`, `setFov`) consume them via one `applyPose` in `three-world.js`.
- `choreography.js`: in story mode `ugh:scene-change` / `ugh:instagram-reveal` no longer choose a pose (the scroll position is the truth); `ugh:forgiven` -> warm accent + flare, `ugh:reset` clears it. Viewport reconciliation and its timers are off in story mode (they exist only for the preset fallback).
- Three empty `aria-hidden` runway spacers are inserted between the scenes while 3D is active (removed on fallback/dispose), so each camera flight is seen between two blocks of text. No HTML file changed; copy, order, buttons, state machine, events untouched.
- `index.js`: starts the story, `Ugh3D.getStoryState()` (API 1.2.0-phase02b), cleanup on fallback/dispose. `ugh3d.css`: `.ugh3d-runway`.
- Viewport change (resize/rotation/profile switch) cross-fades the pose (0.7 s); re-measure keeps the camera at the same point of the story. Follower speed capped at 3.5 viewport heights/s (an instant jump becomes a flight, never a teleport).
- Reduced motion: camera deviation 18 % of normal, no smoothing/breathing/flare, on-demand rendering; lighting/mood still follow the scroll.
- Tests: `tests/phase02b/run.py` (real Chromium + recording Three.js double): 81 pass / 0 fail. Legacy director/choreography simulations still pass. **Real Three.js rendering not seen** (CDN blocked in the build sandbox).
- No dependencies added. Phase 03 not started.
