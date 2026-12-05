/**
 * choreography.js — maps the documented `ugh:*` events to camera presets.
 *
 * Imports no Three.js, so index.js can load it statically and start listening
 * immediately: the app announces `intro` before the 3D world exists, and that
 * (or any later scene) must not be lost.
 *
 * Event -> preset (docs/05 contract):
 *   ugh:scene-change {scene}      intro | evidence | forgiveness | instagram  -> same-named preset
 *                                 ("success" is accepted too, but the app never emits it)
 *   ugh:forgiven                  -> success   (crane / pull-back)
 *   ugh:instagram-reveal          -> instagram (settle)
 *   ugh:reset (not in contract)   -> intro     (replay)
 *   ugh:rejection-step            -> ignored here; the rejection visuals are Phase 03
 *
 * Viewport reconciliation (read-only): events propose, the viewport disposes. When scrolling
 * has been idle for a moment, the camera follows the scene section that is actually on screen.
 * This covers cases where the app's announcements and what the visitor sees disagree, e.g. the
 * smooth scroll back to the top on replay passes through the evidence/forgiveness sections and
 * the app's scroll observer announces them again, and scrolling back up to an earlier scene
 * (the app never announces a scene "going back").
 *
 * Phase 02B — SCROLL STORY MODE. When the director runs a scroll story (see scroll-story.js) the scroll
 * position is the only driver of the camera path, so the events no longer choose a pose:
 *   ugh:scene-change / ugh:instagram-reveal   ignored for the camera (the scroll position already says where we are)
 *   ugh:forgiven                              director.accent("forgiven"): warm light + flare on top of the path
 *   ugh:reset                                 director.accent("reset"): warmth back to cool; the app scrolls to the top
 *   ugh:rejection-step                        still ignored (Phase 03)
 * and viewport reconciliation is switched off (nothing to reconcile: the pose is a function of the scroll).
 *
 * This module only calls the camera director. It never writes DOM content, state, buttons or
 * text. It reads scroll position and the bounding boxes of `section[data-scene]` (read-only).
 */
const VALID = { intro: 1, evidence: 1, forgiveness: 1, success: 1, instagram: 1 };
// Which on-screen section a preset belongs to ("success" plays while the forgiveness panel is on screen).
const SECTION_OF = { intro: "intro", evidence: "evidence", forgiveness: "forgiveness", success: "forgiveness", instagram: "instagram" };
const IDLE_MS = 260; // scroll must be quiet this long before the viewport is consulted
const MIN_VISIBLE = 0.35; // a section must cover at least this share of the viewport to count

export function createChoreographer() {
  let director = null;
  let intent = null; // last wanted preset before the world existed
  let touched = false; // a scene beyond `intro` was announced before the world existed
  let scrollHandler = null;
  let idleTimer = 0;
  const bound = [];

  function want(name) {
    if (director && director.isStory && director.isStory()) return; // scroll story: the viewport decides the scene
    if (director) director.play(name);
    else {
      intent = name;
      if (name !== "intro") touched = true;
    }
  }

  function on(type, fn) {
    window.addEventListener(type, fn);
    bound.push([type, fn]);
  }

  on("ugh:scene-change", function (e) {
    const scene = e && e.detail && e.detail.scene;
    if (typeof scene === "string" && VALID[scene] === 1) want(scene);
  });
  on("ugh:forgiven", function () {
    if (director && director.isStory && director.isStory()) director.accent("forgiven");
    else want("success");
  });
  on("ugh:instagram-reveal", function () { want("instagram"); });
  on("ugh:reset", function () {
    if (director && director.isStory && director.isStory()) director.accent("reset");
    else want("intro");
  });

  /** Name of the scene section covering most of the viewport, or null if none clearly does. */
  function dominantSection() {
    const vh = window.innerHeight || document.documentElement.clientHeight || 0;
    if (!vh) return null;
    const nodes = document.querySelectorAll("section[data-scene]");
    let best = null;
    let bestVisible = 0;
    for (let i = 0; i < nodes.length; i++) {
      const r = nodes[i].getBoundingClientRect();
      const visible = Math.max(0, Math.min(r.bottom, vh) - Math.max(r.top, 0));
      if (visible > bestVisible) {
        bestVisible = visible;
        best = nodes[i].getAttribute("data-scene");
      }
    }
    return best && VALID[best] === 1 && bestVisible >= vh * MIN_VISIBLE ? best : null;
  }

  function reconcile() {
    idleTimer = 0;
    if (!director) return;
    const current = director.getPreset();
    if (current === null) return; // manual camera: leave it alone
    const seen = dominantSection();
    if (seen && SECTION_OF[current] !== seen) director.play(seen);
  }

  function readScrollProgress() {
    const el = document.documentElement;
    const max = el.scrollHeight - window.innerHeight;
    return max > 0 ? (window.scrollY || el.scrollTop || 0) / max : 0;
  }

  return {
    /** Called once the world exists. Applies the scene the visitor is already in. */
    attach(dir) {
      director = dir;
      const story = !!(director.isStory && director.isStory());
      scrollHandler = function () {
        if (!director) return;
        director.markScrollDirty(); // only raises a flag (+ requests a frame); the position is read once per frame
        if (story) return; // no timers, no reconciliation: the pose follows the scroll position directly
        if (idleTimer) clearTimeout(idleTimer);
        idleTimer = setTimeout(reconcile, IDLE_MS);
      };
      window.addEventListener("scroll", scrollHandler, { passive: true });
      director.setScrollSource(readScrollProgress);

      if (story) {
        // A forgiven/reset announced before the world existed: forgiven wins only if it was the last word.
        if (intent === "success") director.accent("forgiven");
        return;
      }
      if (intent === null || (intent === "intro" && !touched)) {
        director.play("intro", { fromStart: true }); // opening dolly-in
      } else {
        director.play(intent, { instant: true }); // visitor is already further in: no replayed intro
      }
    },

    /** Stop listening (fallback / dispose). Safe to call twice. */
    destroy() {
      bound.forEach(function (b) { window.removeEventListener(b[0], b[1]); });
      bound.length = 0;
      if (scrollHandler) window.removeEventListener("scroll", scrollHandler);
      scrollHandler = null;
      if (idleTimer) clearTimeout(idleTimer);
      idleTimer = 0;
      director = null;
    }
  };
}
