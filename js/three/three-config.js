/**
 * three-config.js — every tunable number of the 3D layer lives here.
 * Treat as read-only at runtime (deep-frozen). Units: world units unless noted.
 * Palette follows docs/07-DESIGN-SYSTEM.md (tokens.css).
 */
function deepFreeze(obj) {
  Object.keys(obj).forEach((k) => {
    if (obj[k] && typeof obj[k] === "object") deepFreeze(obj[k]);
  });
  return Object.freeze(obj);
}

export const CONFIG = deepFreeze({
  apiVersion: "1.2.0-phase02b",

  camera: {
    fov: 38, // degrees, vertical. Natural, slightly telephoto: little distortion.
    near: 0.1,
    far: 90, // farthest content is the backdrop at z = -24 (about 40 units from the open pose)
    position: { x: 0, y: 0.4, z: 9 },
    target: { x: 0, y: 0, z: 0 },
    fovMin: 10,
    fovMax: 100
  },

  renderer: {
    antialias: { desktop: true, mobile: false },
    maxPixelRatio: { desktop: 2, mobile: 1.5 },
    maxFps: { desktop: 60, mobile: 45 }
  },

  // "Mobile" profile: small viewport OR a touch-first device.
  mobile: { mediaQuery: "(max-width: 820px), (hover: none) and (pointer: coarse)" },

  colors: {
    fog: 0x090a0e, // = --bg-950
    gold: 0xc6a46a, // = --gold-500
    goldSoft: 0xe7cca0, // = --gold-300
    ivory: 0xf4efe6, // = --ivory
    // rgb triplets for the canvas-drawn backdrop gradient
    goldRgb: "198,164,106",
    emberRgb: "185,106,85" // = --alert, used very faintly
  },

  fog: { density: 0.032 },

  lighting: {
    hemisphere: { sky: 0x2b2620, ground: 0x0b0c11, intensity: 0.7, coolSky: 0x1b2230, warmSky: 0x4a3a22 },
    key: { color: 0xffd8a0, intensity: 2.4, position: { x: 5, y: 6, z: 7 }, coolColor: 0xdfe5f2 }, // coolColor: investigation tone, blended to `color` by pose.warm
    rim: { color: 0xf4efe6, intensity: 0.9, position: { x: -7, y: 2.5, z: -5 } }
  },

  environment: {
    backdrop: {
      z: -24,
      opacity: 0.55,
      textureSize: 256,
      viewMargin: 1.6 // oversize so Phase 02 camera moves never reveal an edge
    },
    // Large translucent panels with a hairline frame. Pure depth cues.
    panels: [
      { w: 7, h: 10, x: -5.6, y: 0.4, z: -3, ry: 0.34, opacity: 0.07 },
      { w: 8, h: 11, x: 6.2, y: -0.4, z: -6.5, ry: -0.3, opacity: 0.05 },
      { w: 13, h: 7.5, x: 0.4, y: 1.2, z: -11, ry: 0.04, opacity: 0.04 }
    ],
    panelMaterial: { metalness: 0.7, roughness: 0.25 },
    frameOpacity: 0.16,
    // Panels move toward the centre on narrow (portrait) screens.
    layout: { referenceAspect: 16 / 9, minScale: 0.5 },
    // Phase 02 depth props: hairline frames only (no fill, no animation of their own).
    // Positions are fractions of the visible half-width at the prop's depth, so they
    // stay on screen on portrait phones. Camera parallax is what moves them.
    // fx: centre (-1 left edge .. 1 right edge), fw: width as a fraction of the visible
    // width, h/y: world units, ry: yaw in radians.
    // Phase 02B story set (all hairlines / very faint fills; drawn once, moved only by the camera):
    //  gates    rectangular frames along the flight corridor (the camera visibly passes them)
    //  grid     faint floor grid: the strongest parallax cue
    //  evidence three staggered "evidence" frames that light up one by one with scroll (pose.ev)
    //  halo     concentric rings that open on the success scene (pose.halo)
    //  dock     ghost frame where the Phase 03 phone will appear (pose.dock)
    story: {
      gates: [
        { w: 10, h: 6, x: 0.0, y: 0.2, z: 3.0, ry: 0.0, opacity: 0.20 },
        { w: 11, h: 6.6, x: 0.6, y: 0.1, z: -1.5, ry: 0.05, opacity: 0.17 },
        { w: 12, h: 7.2, x: -0.5, y: 0.3, z: -6.0, ry: -0.05, opacity: 0.15 },
        { w: 13, h: 7.8, x: 0.4, y: 0.0, z: -10.5, ry: 0.04, opacity: 0.13 },
        { w: 14, h: 8.4, x: -0.3, y: 0.2, z: -15.0, ry: -0.03, opacity: 0.11 },
        { w: 15, h: 9.0, x: 0.2, y: 0.1, z: -19.5, ry: 0.02, opacity: 0.09 }
      ],
      grid: { y: -3.4, halfX: 26, zNear: 12, zFar: -34, step: 2.6, opacity: 0.11 },
      evidence: [
        { w: 2.6, h: 3.4, x: -3.6, y: 0.5, z: -1.2, ry: 0.5 },
        { w: 2.6, h: 3.4, x: 3.9, y: -0.2, z: -3.4, ry: -0.5 },
        { w: 2.6, h: 3.4, x: -4.2, y: 0.9, z: -5.8, ry: 0.42 }
      ],
      evidenceFill: 0.07,
      evidenceFrame: 0.7,
      halo: { z: -7.5, y: 0.9, radii: [3.6, 5.4, 7.6], opacity: 0.30, segments: 96 },
      dock: { w: 2.2, h: 4.5, x: 0, y: 0.2, z: -2.2, opacity: 0.30 }
    },
    props: {
      enabled: true,
      items: [
        { fx: -0.92, fw: 0.14, h: 8, y: 0.2, z: 1.6, ry: 0.22, opacity: 0.24 }, // foreground
        { fx: 0.92, fw: 0.18, h: 10, y: -0.3, z: -1.4, ry: -0.2, opacity: 0.18 }, // mid
        { fx: -0.78, fw: 0.14, h: 11, y: 0.5, z: -7.5, ry: 0.12, opacity: 0.12 } // far
      ]
    }
  },

  // Phase 02 — scene cinematography. A pose is spherical around the look-at
  // point: az (deg, + = camera to the right), r (distance), y (camera height),
  // ty (look-at height). spread/glow shape the depth props (see environment.js).
  cinematography: {
    home: { az: -2.5, r: 9.4, y: 0.5, ty: 0.1 }, // = intro rest pose; deltas are measured from here
    lateral: { referenceAspect: 16 / 9, min: 0.4 }, // orbit shrinks on narrow viewports
    mobile: { motionScale: 0.6, durationScale: 0.75 }, // shorter, smaller moves on the mobile profile
    backdropReferenceZ: 17.5, // backdrop is sized for the farthest camera position (story open pose)
    scenes: {
      // Dolly-in (also the replay rest pose). Starts farther back and slightly right.
      intro: { az: -2.5, r: 9.4, y: 0.5, ty: 0.1, spread: 1, glow: 1, duration: 3.0, ease: "outCubic",
        from: { az: 3.5, r: 12.8, y: 0.05, ty: 0.1 } },
      // Lateral orbit + push-in: foreground and background layers visibly slide against each other.
      // spread 0.92 (not >1): the +8.5deg orbit already shifts the foreground props toward the screen
      // edges; at 1.08 the right one was fully off-screen on desktop (layout review, docs/06).
      evidence: { az: 8.5, r: 8.3, y: 0.4, ty: 0.05, spread: 0.92, glow: 1.15, duration: 2.0, ease: "inOutCubic" },
      // Settle: orbit back to centre, props draw in and dim so the single panel owns the frame.
      forgiveness: { az: 0.5, r: 8.8, y: 0.3, ty: 0, spread: 0.82, glow: 0.85, duration: 1.8, ease: "outQuart" },
      // Crane / pull-back on ugh:forgiven. Warmer, wider depth set.
      success: { az: -5, r: 11.4, y: 1.55, ty: 0.15, spread: 1.2, glow: 1.45, duration: 2.6, ease: "inOutSine" },
      // Final calm composition once the phone section is revealed (Phase 03 builds on this).
      instagram: { az: 0, r: 10.6, y: 0.9, ty: 0.1, spread: 1.1, glow: 1.3, duration: 1.6, ease: "outCubic" }
    },
    // Transient scroll parallax: scrolling nudges the camera vertically (world units per
    // full-page of scroll), then it eases back to the preset pose once scrolling stops.
    scroll: {
      enabled: true,
      gain: 2.4,
      max: { desktop: 0.55, mobile: 0.28 },
      response: 6, // 1/s, follows the target
      hold: 0.15, // s of no scrolling before the offset starts returning
      decay: 3.2 // 1/s, return speed (offset < 2 mm after ~2 s)
    }
  },

  // Phase 02B — scroll-driven story. The camera pose is a function of the scroll position:
  // `stops` are scroll anchors measured from the real DOM (see scroll-story.js); `keys` are the poses at
  // those anchors; a monotone cubic spline joins them, so the path is smooth and never overshoots.
  // Pose channels: az (deg) r y tx ty tz (world) fov (deg) roll (deg) | spread glow (depth props)
  //   warm 0 cool..1 warm | key light multiplier | fog density multiplier | dust opacity multiplier
  //   ev evidence lighting 0..3 | halo 0..1 | dock 0..1
  story: {
    // Empty, aria-hidden spacers inserted between the scenes (only while 3D is active) so the flight is seen
    // in full between two blocks of text. Heights are fractions of the viewport height.
    runways: { desktop: [0.9, 0.8, 0.9], mobile: [0.85, 0.62, 0.7] },
    response: { desktop: 5.5, mobile: 6.5 }, // 1/s, how tightly the camera follows the scroll position
    maxSpeedVh: 3.5, // the followed position never travels faster than this many viewport heights per second:
                   // an instant jump (replay, anchor, scrollbar drag) becomes a flight through the story, never a teleport
    release: 14, // px of scroll after which a goToPreset() override starts to release
    releaseTime: 0.9, // s
    viewportBlend: 0.7, // s: pose cross-fade after a resize / rotation changed the viewport class or aspect
    breath: { az: 0.3, y: 0.035, rate: 0.23 }, // idle camera breathing (deg, units), time based and tiny
    ignite: { duration: 2.6, key: 0.18, dust: 0, glow: 0.55 }, // lights come up after load (time based, not camera)
    reducedAmplitude: 0.18, // camera deviation from home under prefers-reduced-motion; lighting still follows scroll
    minGapPx: 24, // minimum scroll distance between two stops
    forgiven: { skippedWarm: 0.6, fade: 1.6 }, // warm/halo share when the visitor skipped forgiveness
    flare: { decay: 1.1, key: 0.55, glow: 0.35, r: 0.7, halo: 0.25 }, // one-shot accent on ugh:forgiven
    // goToPreset(name) -> story key
    presetKeys: { intro: "introRead", evidence: "evB", forgiveness: "forgiveRest", success: "success", instagram: "instagram" },
    // Scroll anchors. ref: zero | max | section id | runway id | phone. edge: top | mid | bottom (element edge or
    // centre brought to the viewport top / centre / bottom). vh: extra offset in viewport heights.
    stops: [
      { id: "open", scene: "intro", at: { ref: "zero" } },
      { id: "introRead", scene: "intro", at: { ref: "intro", edge: "top", vh: 0.45 } },
      { id: "introExit", scene: "intro", at: { ref: "runway1", edge: "top", vh: 0 } },
      { id: "evA", scene: "evidence", at: { ref: "evidence", edge: "top", vh: -0.4 } },
      { id: "evB", scene: "evidence", at: { ref: "evidence", edge: "mid", vh: 0 } },
      { id: "evC", scene: "evidence", at: { ref: "evidence", edge: "bottom", vh: 0.55 } },
      { id: "forgiveRest", scene: "forgiveness", at: { ref: "forgiveness", edge: "top", vh: -0.3 } },
      { id: "forgiveHold", scene: "forgiveness", at: { ref: "forgiveness", edge: "bottom", vh: 0.3 } },
      { id: "success", scene: "success", at: { ref: "instagram", edge: "top", vh: -0.5 } },
      { id: "successHold", scene: "success", at: { ref: "phone", edge: "mid", vh: -0.5 } },
      { id: "instagram", scene: "instagram", at: { ref: "phone", edge: "mid", vh: 0 } },
      { id: "end", scene: "instagram", at: { ref: "max" } }
    ],
    // Poses. Scene 01 intro: dark and far, dolly-in as the text is read, hand-off to the evidence flight.
    // Scene 02 evidence: orbit right -> centre -> left while pushing through the gates toward the frames.
    // Scene 03 forgiveness: pull back, long lens, dim: one calm composition, held while the question is read.
    // Scene 04 success: crane up and back, warm light, halo opens.
    // Scene 05 instagram: settle low and centred on the dock where the Phase 03 phone appears.
    keys: {
      open:        { az: 7.5,  r: 15.5, y: 0.15, tx: 0, ty: 0.1,  tz: -1.0, fov: 36, roll: 0.0,  spread: 1.15, glow: 0.45, warm: 0.05, key: 0.35, fog: 1.5,  dust: 0.7, ev: 0,   halo: 0, dock: 0 },
      introRead:   { az: 2.5,  r: 12.6, y: 0.4,  tx: 0, ty: 0.1,  tz: -0.5, fov: 37, roll: 0.0,  spread: 1.05, glow: 0.8,  warm: 0.12, key: 0.85, fog: 1.15, dust: 1.0, ev: 0,   halo: 0, dock: 0 },
      introExit:   { az: -2.5, r: 10.4, y: 0.5,  tx: 0, ty: 0.1,  tz: 0.0,  fov: 38, roll: 0.0,  spread: 1.0,  glow: 1.0,  warm: 0.15, key: 1.0,  fog: 1.0,  dust: 1.0, ev: 0.1, halo: 0, dock: 0 },
      evA:         { az: 9.0,  r: 8.8,  y: 0.55, tx: 0, ty: 0.05, tz: -2.0, fov: 38, roll: -0.7, spread: 0.92, glow: 1.1,  warm: 0.1,  key: 1.0,  fog: 0.95, dust: 1.0, ev: 0.5, halo: 0, dock: 0 },
      evB:         { az: 2.0,  r: 7.4,  y: 0.3,  tx: 0, ty: 0.05, tz: -3.8, fov: 39, roll: 0.5,  spread: 0.92, glow: 1.2,  warm: 0.08, key: 1.05, fog: 0.9,  dust: 1.0, ev: 1.6, halo: 0, dock: 0 },
      evC:         { az: -7.5, r: 6.6,  y: 0.2,  tx: 0, ty: 0.1,  tz: -5.4, fov: 39, roll: -0.5, spread: 0.92, glow: 1.25, warm: 0.1,  key: 1.0,  fog: 0.9,  dust: 1.05, ev: 2.9, halo: 0, dock: 0 },
      forgiveRest: { az: 0.5,  r: 8.2,  y: 0.25, tx: 0, ty: 0.0,  tz: -2.0, fov: 34, roll: 0.0,  spread: 0.8,  glow: 0.8,  warm: 0.3,  key: 0.8,  fog: 1.15, dust: 0.8, ev: 0.4, halo: 0, dock: 0 },
      forgiveHold: { az: 0.5,  r: 8.2,  y: 0.25, tx: 0, ty: 0.0,  tz: -2.0, fov: 34, roll: 0.0,  spread: 0.8,  glow: 0.8,  warm: 0.3,  key: 0.8,  fog: 1.15, dust: 0.8, ev: 0.4, halo: 0, dock: 0 },
      success:     { az: -6.0, r: 13.8, y: 2.5,  tx: 0, ty: 0.2,  tz: -1.0, fov: 40, roll: 0.8,  spread: 1.25, glow: 1.5,  warm: 1.0,  key: 1.35, fog: 0.7,  dust: 1.3, ev: 0.8, halo: 1, dock: 0.2 },
      successHold: { az: -3.5, r: 12.8, y: 1.9,  tx: 0, ty: 0.2,  tz: -1.0, fov: 39, roll: 0.3,  spread: 1.2,  glow: 1.45, warm: 1.0,  key: 1.3,  fog: 0.72, dust: 1.25, ev: 0.8, halo: 1, dock: 0.5 },
      instagram:   { az: 0.0,  r: 10.4, y: 0.9,  tx: 0, ty: 0.3,  tz: -1.0, fov: 38, roll: 0.0,  spread: 1.1,  glow: 1.3,  warm: 1.0,  key: 1.2,  fog: 0.85, dust: 1.1, ev: 0.8, halo: 1, dock: 1 },
      end:         { az: 0.0,  r: 10.4, y: 0.9,  tx: 0, ty: 0.3,  tz: -1.0, fov: 38, roll: 0.0,  spread: 1.1,  glow: 1.3,  warm: 1.0,  key: 1.2,  fog: 0.85, dust: 1.1, ev: 0.8, halo: 1, dock: 1 }
    }
  },

  particles: {
    count: { desktop: 90, mobile: 45 },
    seed: 20261205, // deterministic layout
    volume: { x: 15, y: 8.5, zNear: 6, zFar: -16 }, // Phase 02B: the camera now travels through this volume
    size: { min: 0.02, max: 0.09 }, // world-space diameter
    alpha: { min: 0.3, max: 0.75 }, // before depth fade
    depthFade: 0.45, // farthest particles keep this fraction of their alpha
    drift: { amplitude: 0.55, speedMin: 0.05, speedMax: 0.16 }, // speed in rad/s
    opacity: 0.9,
    maxPointPx: 24,
    minXScale: 0.22 // x-spread multiplier floor on very narrow viewports
  },

  // prefers-reduced-motion: particles are frozen and rendering becomes
  // on-demand (one frame per resize / API request) instead of continuous.
  reducedMotion: { driftScale: 0 }
});
