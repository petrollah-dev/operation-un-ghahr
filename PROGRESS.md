# Project progress

**Last updated:** 2026-12-05
**Current phase:** 3D Phase 02B (scroll-driven cinematic story) implemented and tested against a recording Three.js double in real Chromium; real Three.js/WebGL output NOT seen. Before that: 3D Phase 02 implemented; QA corrections applied and deterministic/static checks pass. Real-WebGL rendering and browser-driven end-to-end tests remain unverified in this review environment. Phase 03 not started.

## Completed
- [x] Creative direction (Balanced 3D), ownership boundaries, storyboard, state machine spec, integration contract
- [x] Agent A base implementation (four scenes, state machine, typewriter, DOM animations)
- [x] Direct-forgiveness-entry state bug fixed
- [x] 3D Phase 01 - Environment Foundation (docs/06 "Phase 01 as built")
- [x] 3D Phase 02 - Scene Cinematography (docs/06 "Phase 02 as built")
- [x] QA fix: particle fragment shader uses correctly ordered `smoothstep` edges
- [x] QA fix: manual camera setters clear in-flight scroll parallax state
- [x] QA fix: depth prop narrowed to avoid centre-column overlap in projection review
- [x] QA fix: layout review values synchronized with current config; event/asset docs synchronized

## Phase 01 acceptance - status
| Criterion | Status |
|---|---|
| App works with WebGL off / Three.js failing to load | PASS (real Chromium) |
| Canvas behind DOM, pointer-events none | PASS (mock run) |
| Resize/orientation, pixel ratio cap, mobile profile | PASS vs mock; not on real GPU |
| Reduced motion, no rendering while tab hidden | PASS vs mock |
| No console errors | PASS in tested scenarios |
| Real Three.js r160 renders particles/lights/panels | NOT VERIFIED |
| GLSL particle shader compiles | NOT VERIFIED |
| Mobile performance on real device | NOT VERIFIED |
| Phase 01 tests re-run after Phase 02 changes | NOT DONE |

## Phase 02 acceptance - status
| Criterion (docs/06) | Status |
|---|---|
| Camera director with named presets (intro/evidence/forgiveness/success/instagram) | PASS (mock + node simulation) |
| Scene-change / forgiven / reveal / reset listeners | PASS |
| Every scene transition repeatable | PASS (identical rest poses on a second run; identical at 60/30/10 fps in simulation) |
| Camera settles before long copy is read | PASS by timing (evidence 2.0 s, forgiveness 1.8 s, at rest while the question is read); not judged by eye |
| Reduced motion = instant transitions, no parallax | PASS vs mock (incl. toggling mid-transition) |
| No conflict with GSAP DOM transforms | PASS by construction (no DOM writes); not observed visually |
| Mobile: smaller moves, shorter durations, capped parallax | PASS vs mock; not on a real device |
| Depth props / parallax look right | NOT VERIFIED by eye (geometry reviewed numerically; evidence spread fixed 1.08 -> 0.92) |
| Scroll-linked camera only where useful | PASS vs mock (vertical nudge only, capped, decays) |
| Real-browser visual check | NOT DONE |
| Real Three.js shader compile / GPU output | NOT VERIFIED |
| Phase 02 browser Playwright suite in this review environment | BLOCKED: Playwright browser binary absent; system Chromium policy blocks local URLs |

Tests run 2026-12-05 (mock renderer): fallback 3/3, desktop 31/31, reduced 8/8, resize 8/8, mobile 11/11, `director_sim.mjs` all pass.

## Not yet completed
- [ ] Verify Phase 01 + Phase 02 by eye in a real browser with real Three.js (HANDOFF.md)
- [ ] Re-run Phase 01 tests after the Phase 02 changes
- [ ] Claude 3D Phase 03 (rejection visuals, 3D phone)
- [ ] Final cross-device QA, GitHub Pages deployment verification
- [ ] Vendor Three.js (optional, recommended)
- [ ] Commit baseline

## Notes
- Original open items: fifth rejection wording confirmation; optional audio.
- `ugh:reset` is now documented as an optional replay event in docs/05.
- QA review: `node tests/phase02/director_sim.mjs` PASS (including manual-camera/scroll regression); `node tests/phase02/choreography_sim.mjs` PASS; `python tests/phase02/layout_review.py` PASS with no overlap/backdrop issues; JS syntax, Python compilation, HTML local references and CSS parse checks PASS. Browser/real-GPU checks remain outstanding.


## Phase 02B — Cinematic scroll story (2026-12-05)
Acceptance (prompt Phase 02B section 6):
| Criterion | Status |
|---|---|
| Camera motion truly depends on scroll progress | PASS (functional: pose at every stop equals the configured key pose; reverse scroll reproduces poses; no time-based camera motion except sub-0.1 u breathing) |
| >= 4 continuous cinematic transitions | PASS (functional: introExit->evA, evC->forgiveRest, forgiveHold->success, successHold->instagram each move > 1.2 u with no frame step > 0.5 u) |
| Scenes not just cards entering from below | PASS by construction (camera/lights/fog/environment move with scroll); DOM reveal untouched |
| Each scene has a defined path and visual target | PASS (docs/06 "Phase 02B as built") |
| Text/buttons still work | PASS (buttons are top element, 5 rejections: 0 px page jump, camera stable) |
| Forward/back scroll without jump | PASS (functional) |
| Mobile acceptable | PASS functional at 360/390/430 + rotation; NOT seen on a real device |
| Functional + regression tests | PASS: 81/81 browser (mock renderer) + legacy director/choreography/layout simulations |
| Previous structure/logic preserved | PASS (no change to index.html, app.js, experience-state.js, event-bus.js, copy) |
| **Visual quality of the real 3D output** | **NOT VERIFIED** (Three.js r160 cannot be downloaded in this sandbox) |
