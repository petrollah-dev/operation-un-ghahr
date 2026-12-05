/**
 * camera-director.js — camera positioning primitives (Phase 01) plus named
 * scene presets, tweening and transient scroll parallax (Phase 02).
 *
 * No Three.js import: it only needs an object with `position.set()` and
 * `lookAt()`. All movement is JS-driven on the 3D camera; nothing here touches
 * the DOM, so it cannot conflict with GSAP-owned transforms.
 *
 * Pose = spherical around the look-at point:
 *   az (rad)  camera azimuth, + = camera to the right
 *   r         horizontal distance (dolly)
 *   y         camera height, ty = look-at height
 *   spread / glow  depth-prop layout + brightness (consumed via onPose)
 *
 * Phase 02B — SCROLL STORY MODE (`setStory`). When a scroll story is attached the pose is no longer
 * tweened between presets: it is a pure function of the (smoothed) scroll position,
 * `pose = story.sample(smoothedScrollY)`, plus small time-based accents (breathing, ignite, the
 * `forgiven` flare). The Phase 02 presets survive as overrides: goToPreset() blends to the preset's
 * story key pose and releases back to the scroll path as soon as the visitor scrolls. Without a story
 * (or after setStory(null)) every Phase 01/02 behaviour below is unchanged.
 *
 * Frame rules (important for the render loop in three-world.js):
 *   - `advance(dt)` is called from inside the frame callback and NEVER calls
 *     onChange (that would schedule a second rAF).
 *   - everything else (setters, play, reset) calls onChange so on-demand
 *     (reduced-motion / stopped) rendering repaints.
 */
const DEG = Math.PI / 180;

const EASE = {
  outCubic: (u) => 1 - Math.pow(1 - u, 3),
  outQuart: (u) => 1 - Math.pow(1 - u, 4),
  inOutCubic: (u) => (u < 0.5 ? 4 * u * u * u : 1 - Math.pow(-2 * u + 2, 3) / 2),
  inOutSine: (u) => -(Math.cos(Math.PI * u) - 1) / 2
};

const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const KEYS = ["az", "r", "y", "tx", "ty", "tz", "spread", "glow"];
const copyPose = (p) => ({ az: p.az, r: p.r, y: p.y, tx: p.tx, ty: p.ty, tz: p.tz, spread: p.spread, glow: p.glow });

/**
 * @param {object} camera  anything with position.set(x,y,z) and lookAt(x,y,z)
 * @param {object} cfg     CONFIG.camera
 * @param {Function} onChange  (viewportChanged?: boolean) => void
 * @param {{cinematography?: object, canAnimate?: () => boolean, onPose?: (pose:object) => void}} [opts]
 */
export function createCameraDirector(camera, cfg, onChange, opts) {
  opts = opts || {};
  const cine = opts.cinematography || null;
  const canAnimate = opts.canAnimate || function () { return false; };
  const onPose = opts.onPose || function () {};
  const storyCfg = opts.story || null; // CONFIG.story (story-mode tuning)

  const pos = { x: cfg.position.x, y: cfg.position.y, z: cfg.position.z };
  const tgt = { x: cfg.target.x, y: cfg.target.y, z: cfg.target.z };
  const finite = (...n) => n.every((v) => typeof v === "number" && Number.isFinite(v));

  const vp = { aspect: 16 / 9, mobile: false };
  let cur = poseFromVectors(pos, tgt, 1, 1);
  let tween = null;
  let presetName = null;
  let manual = false; // true after setPosition/setTarget until the next preset

  const scroll = { value: 0, target: 0, lastP: null, dirty: false, idle: 0, provider: null };

  // Phase 02B story mode state
  let story = null;
  let fovLocked = false; // setFov() called manually: the story stops driving fov until reset()
  const st = {
    y: 0, sy: 0, t: 0, ign: 1, fw: 0, forgiven: false, flare: 0, reduced: false,
    ovName: null, ovW: 0, ovTarget: 0, ovY: 0,
    ch: null, ov: null, ix: null,
    last: null, carry: null, pw: 0 // viewport-change carry: the old pose fades into the new one (no jump on rotate/resize)
  };
  const smooth = (u) => u * u * (3 - 2 * u);
  const approach = (v, target, step) => (v < target ? Math.min(target, v + step) : Math.max(target, v - step));

  function poseFromVectors(p, t, spread, glow) {
    const dx = p.x - t.x;
    const dz = p.z - t.z;
    return { az: Math.atan2(dx, dz), r: Math.hypot(dx, dz), y: p.y, tx: t.x, ty: t.y, tz: t.z, spread: spread, glow: glow };
  }

  /** Pose -> camera. Never notifies. */
  function writeCamera() {
    const off = manual ? 0 : scroll.value;
    pos.x = cur.tx + cur.r * Math.sin(cur.az);
    pos.y = cur.y + off;
    pos.z = cur.tz + cur.r * Math.cos(cur.az);
    tgt.x = cur.tx;
    tgt.y = cur.ty + off;
    tgt.z = cur.tz;
    camera.position.set(pos.x, pos.y, pos.z);
    if (story && !manual) {
      if (cur.fov !== undefined && !fovLocked && Math.abs(camera.fov - cur.fov) > 0.005) {
        camera.fov = cur.fov;
        camera.updateProjectionMatrix();
      }
      if (camera.up && typeof camera.up.set === "function") {
        const rr = (cur.roll || 0) * DEG;
        camera.up.set(Math.sin(rr), Math.cos(rr), 0); // set before lookAt: a cinematic dutch angle
      }
    }
    camera.lookAt(tgt.x, tgt.y, tgt.z);
  }

  /* ------------------------------------------------------------------
     Phase 02B: story helpers
     ------------------------------------------------------------------ */
  function storyDuration(name) {
    return Math.max(0.05, durationOf(name));
  }

  /** scroll pose + overrides + accents -> `cur`. Never notifies. */
  function applyStory(dt) {
    const ch = st.ch;
    const ix = st.ix;
    const sc = storyCfg;
    story.sample(st.sy, ch);

    if (st.ovW > 0 && st.ov) {
      const e = smooth(st.ovW);
      for (let i = 0; i < ch.length; i++) ch[i] += (st.ov[i] - ch[i]) * e;
    }

    // lights come up after load (time based; the camera path itself is never time based)
    if (st.ign < 1) {
      const g = smooth(st.ign);
      ch[ix.key] *= sc.ignite.key + (1 - sc.ignite.key) * g;
      ch[ix.dust] *= sc.ignite.dust + (1 - sc.ignite.dust) * g;
      ch[ix.glow] *= sc.ignite.glow + (1 - sc.ignite.glow) * g;
    }
    // warmth that was "earned" by forgiving; a skipped forgiveness keeps part of it
    const warmShare = sc.forgiven.skippedWarm + (1 - sc.forgiven.skippedWarm) * smooth(st.fw);
    ch[ix.warm] *= warmShare;
    ch[ix.halo] *= warmShare;

    if (st.flare > 0) {
      const f = st.flare;
      ch[ix.key] += sc.flare.key * f;
      ch[ix.glow] += sc.flare.glow * f;
      ch[ix.r] += sc.flare.r * f;
      ch[ix.halo] += sc.flare.halo * f;
    }

    if (!st.reduced) {
      const w = st.t * sc.breath.rate;
      ch[ix.az] += Math.sin(w * 1.3) * sc.breath.az;
      ch[ix.y] += Math.sin(w * 0.9 + 1.7) * sc.breath.y;
    }

    if (st.pw > 0) {
      const e = smooth(st.pw);
      for (let i = 0; i < ch.length; i++) ch[i] += (st.carry[i] - ch[i]) * e;
    }
    st.last.set(ch);

    for (let i = 0; i < ch.length; i++) cur[story.channels[i]] = ch[i];
    cur.az *= DEG; // story azimuth is authored in degrees; the pose uses radians (roll/fov stay in degrees)
  }

  /** One story step: follow the scroll, advance overrides/accents, write the camera. */
  function stepStory(dt, snap) {
    const sc = storyCfg;
    if (story.isDirty()) st.sy = story.refresh(st.sy);
    st.y = story.readY();
    st.t += dt;

    if (st.ign < 1) st.ign = snap || st.reduced ? 1 : Math.min(1, st.ign + dt / sc.ignite.duration);

    if (snap || st.reduced) st.sy = st.y;
    else {
      const k = vp.mobile ? sc.response.mobile : sc.response.desktop;
      let step = (st.y - st.sy) * (1 - Math.exp(-k * dt));
      const cap = sc.maxSpeedVh * (window.innerHeight || 800) * dt; // px per frame
      if (step > cap) step = cap; else if (step < -cap) step = -cap;
      st.sy += step;
      if (Math.abs(st.y - st.sy) < 0.05) st.sy = st.y;
    }

    if (st.ovTarget === 1 && Math.abs(st.y - st.ovY) > sc.release) st.ovTarget = 0; // the visitor scrolled: back to the path
    if (st.ovW !== st.ovTarget) {
      const dur = st.ovTarget === 1 ? storyDuration(st.ovName) : sc.releaseTime;
      st.ovW = snap ? st.ovTarget : approach(st.ovW, st.ovTarget, dt / dur);
    }
    if (st.ovW === 0 && st.ovTarget === 0) st.ovName = null;

    const fwTarget = st.forgiven ? 1 : 0;
    st.fw = snap || st.reduced ? fwTarget : approach(st.fw, fwTarget, dt / sc.forgiven.fade);
    if (st.flare > 0) {
      st.flare = snap || st.reduced ? 0 : st.flare * Math.exp(-dt / sc.flare.decay);
      if (st.flare < 0.003) st.flare = 0;
    }

    if (st.pw > 0) st.pw = snap || st.reduced ? 0 : Math.max(0, st.pw - dt / sc.viewportBlend);
    applyStory(dt);
    writeCamera();
    onPose(cur);
  }

  /** Manual setters write pos/tgt directly (Phase 01 behaviour). */
  function applyManual() {
    camera.position.set(pos.x, pos.y, pos.z);
    camera.lookAt(tgt.x, tgt.y, tgt.z);
    onChange();
  }

  function enterManual() {
    tween = null;
    manual = true;
    presetName = null;
    // Manual camera control suspends scroll parallax. Clear any in-flight
    // offset so isMoving() cannot remain true while advance() is disabled.
    scroll.value = 0;
    scroll.target = 0;
    scroll.dirty = false;
    scroll.idle = 0;
    scroll.lastP = scroll.provider ? clamp(scroll.provider(), 0, 1) : null;
  }

  /** Preset -> concrete pose for the current viewport/profile. */
  function resolve(name, which) {
    const s = cine.scenes[name];
    const src = which === "from" ? Object.assign({}, s, s.from) : s;
    const h = cine.home;
    const k = vp.mobile ? cine.mobile.motionScale : 1;
    const lat = clamp(vp.aspect / cine.lateral.referenceAspect, cine.lateral.min, 1);
    return {
      az: (h.az + (src.az - h.az) * k * lat) * DEG,
      r: h.r + (src.r - h.r) * k,
      y: h.y + (src.y - h.y) * k,
      tx: 0,
      ty: h.ty + (src.ty - h.ty) * k,
      tz: 0,
      spread: src.spread,
      glow: src.glow
    };
  }

  function durationOf(name) {
    return cine.scenes[name].duration * (vp.mobile ? cine.mobile.durationScale : 1);
  }

  function scrollMax() {
    return vp.mobile ? cine.scroll.max.mobile : cine.scroll.max.desktop;
  }

  const api = {
    /* ----- Phase 01 primitives (behaviour unchanged) ----- */
    setPosition(x, y, z) {
      if (!finite(x, y, z)) return false;
      enterManual();
      pos.x = x; pos.y = y; pos.z = z;
      applyManual();
      return true;
    },
    setTarget(x, y, z) {
      if (!finite(x, y, z)) return false;
      enterManual();
      tgt.x = x; tgt.y = y; tgt.z = z;
      applyManual();
      return true;
    },
    setFov(deg) {
      if (!finite(deg)) return false;
      fovLocked = true; // Phase 02B: a manual fov wins over the story until reset()
      camera.fov = Math.min(cfg.fovMax, Math.max(cfg.fovMin, deg));
      camera.updateProjectionMatrix();
      onChange(true); // fov change also affects point-size scale
      return true;
    },
    reset() {
      tween = null;
      manual = false;
      presetName = null;
      fovLocked = false;
      st.ovW = st.ovTarget = 0;
      st.ovName = null;
      scroll.value = scroll.target = 0;
      Object.assign(pos, cfg.position);
      Object.assign(tgt, cfg.target);
      cur = poseFromVectors(pos, tgt, 1, 1);
      onPose(cur);
      camera.fov = cfg.fov;
      camera.updateProjectionMatrix();
      writeCamera();
      onChange(true);
    },
    getState() {
      return {
        position: { x: pos.x, y: pos.y, z: pos.z },
        target: { x: tgt.x, y: tgt.y, z: tgt.z },
        fov: camera.fov,
        aspect: camera.aspect,
        // Phase 02 (additive)
        preset: api.getPreset(),
        moving: api.isMoving()
      };
    },
    /** Initial placement, no change notification. */
    init() {
      camera.position.set(pos.x, pos.y, pos.z);
      camera.lookAt(tgt.x, tgt.y, tgt.z);
    },

    /* ----- Phase 02 ----- */
    getPresetNames() {
      return cine ? Object.keys(cine.scenes) : [];
    },
    getPreset() {
      if (story) {
        if (manual) return null;
        return st.ovTarget === 1 && st.ovW > 0.5 && st.ovName ? st.ovName : story.sceneAt(st.sy);
      }
      return presetName;
    },
    isMoving() {
      if (story) {
        if (manual) return false;
        return Math.abs(st.sy - story.readY()) > 0.5 || st.ovW !== st.ovTarget || st.flare > 0.02 || st.ign < 1 ||
          st.fw !== (st.forgiven ? 1 : 0);
      }
      return !!tween || Math.abs(scroll.value) > 2e-3 || Math.abs(scroll.target) > 2e-3;
    },

    /**
     * Move to a named preset. Idempotent (same preset again = no restart) unless
     * `force`. Snaps (one render) when instant is requested, the duration is 0,
     * or the world cannot animate right now (reduced motion, hidden tab, stopped).
     * @param {string} name
     * @param {{instant?: boolean, fromStart?: boolean, force?: boolean}} [o]
     * @returns {boolean} false if unknown preset / no cinematography config
     */
    play(name, o) {
      if (!cine || typeof name !== "string" || !Object.prototype.hasOwnProperty.call(cine.scenes, name)) return false;
      o = o || {};
      if (story) {
        const keyId = storyCfg.presetKeys[name];
        if (!keyId) return false;
        if (!o.force && !manual && st.ovName === name && st.ovTarget === 1) return true;
        if (!story.keyPose(keyId, st.ov)) return false;
        manual = false;
        st.ovName = name;
        st.ovTarget = 1;
        st.ovY = story.readY();
        if (o.instant || !canAnimate()) st.ovW = 1;
        applyStory(0);
        writeCamera();
        onPose(cur);
        onChange();
        return true;
      }
      if (!o.force && !o.fromStart && !manual && presetName === name) return true;

      if (manual) {
        cur = poseFromVectors(pos, tgt, cur.spread, cur.glow);
        manual = false;
        scroll.value = scroll.target = 0;
        scroll.dirty = false;
        scroll.idle = 0;
        scroll.lastP = scroll.provider ? clamp(scroll.provider(), 0, 1) : null;
      }
      presetName = name;

      const to = resolve(name);
      const dur = durationOf(name);
      const instant = !!o.instant || dur <= 0 || !canAnimate();

      if (instant) {
        cur = to;
        tween = null;
      } else {
        if (o.fromStart) cur = resolve(name, "from"); // jump to the start frame, then move
        tween = {
          from: copyPose(cur),
          to: to,
          t: 0,
          dur: dur,
          ease: EASE[cine.scenes[name].ease] || EASE.inOutCubic
        };
      }
      writeCamera();
      onPose(cur);
      onChange();
      return true;
    },

    /**
     * Per-frame update. dt in seconds. Does NOT notify (the caller is already
     * inside the frame). @returns {boolean} true if the camera moved.
     */
    advance(dt, snap) {
      if (!cine || manual) return false;
      if (story) {
        stepStory(dt, !!snap);
        return true;
      }
      let changed = false;

      if (tween) {
        tween.t += dt;
        const u = clamp(tween.t / tween.dur, 0, 1);
        const e = tween.ease(u);
        for (let i = 0; i < KEYS.length; i++) {
          const k = KEYS[i];
          cur[k] = tween.from[k] + (tween.to[k] - tween.from[k]) * e;
        }
        if (u >= 1) {
          cur = copyPose(tween.to);
          tween = null;
        }
        onPose(cur);
        changed = true;
      }

      const sc = cine.scroll;
      if (sc.enabled) {
        if (scroll.dirty && scroll.provider) {
          const p = clamp(scroll.provider(), 0, 1);
          if (scroll.lastP !== null) {
            const m = scrollMax();
            scroll.target = clamp(scroll.target - (p - scroll.lastP) * sc.gain, -m, m);
          }
          scroll.lastP = p;
          scroll.dirty = false;
          scroll.idle = 0;
        } else {
          scroll.idle += dt;
          if (scroll.idle > sc.hold && scroll.target !== 0) {
            scroll.target *= Math.exp(-dt * sc.decay);
            if (Math.abs(scroll.target) < 2e-3) scroll.target = 0;
          }
        }
        const d = scroll.target - scroll.value;
        if (d !== 0) {
          if (Math.abs(d) > 1e-3) scroll.value += d * (1 - Math.exp(-sc.response * dt));
          else scroll.value = scroll.target;
          changed = true;
        }
      }

      if (changed) writeCamera();
      return changed;
    },

    /** Finish any move instantly and drop scroll parallax (reduced motion). No notification. */
    settle() {
      if (!cine) return;
      if (story) {
        st.ign = 1;
        st.flare = 0;
        st.ovW = st.ovTarget;
        if (!manual) stepStory(0, true);
        return;
      }
      if (tween) {
        cur = copyPose(tween.to);
        tween = null;
      }
      scroll.value = scroll.target = 0;
      scroll.dirty = false;
      if (!manual) {
        writeCamera();
        onPose(cur);
      }
    },

    /** Viewport/profile changed: re-resolve the active preset (no animation). No notification. */
    setViewport(v) {
      const prevAspect = vp.aspect;
      const prevMobile = vp.mobile;
      vp.aspect = v.aspect > 0 ? v.aspect : vp.aspect;
      vp.mobile = !!v.mobile;
      if (story) {
        if (!st.reduced && (prevMobile !== vp.mobile || Math.abs(prevAspect - vp.aspect) > 0.004)) {
          st.carry.set(st.last); // blend from what was on screen to the pose of the new viewport class
          st.pw = 1;
        }
        story.setProfile({ mobile: vp.mobile, aspect: vp.aspect, reduced: st.reduced });
        return; // the next story step re-resolves the pose; no animation, no jump
      }
      if (!cine || manual || !presetName) return;
      const to = resolve(presetName);
      if (tween) tween.to = to;
      else cur = to;
      if (!tween) {
        writeCamera();
        onPose(cur);
      }
    },

    /** Scroll progress provider: () => 0..1. Read at most once per frame, only after a scroll event. */
    setScrollSource(fn) {
      scroll.provider = typeof fn === "function" ? fn : null;
      scroll.lastP = scroll.provider ? clamp(scroll.provider(), 0, 1) : null;
      scroll.dirty = false;
    },
    markScrollDirty() {
      scroll.dirty = true;
      if (story) onChange(); // wake an idle (on-demand) renderer; the scroll position itself is read in the frame
    },

    /* ----- Phase 02B ----- */
    /**
     * Attach (or detach with null) the scroll story. The story must already be init()ed.
     * @param {object|null} s scroll-story instance
     * @param {{reduced?: boolean}} [o]
     */
    setStory(s, o) {
      if (!s) {
        story = null;
        st.ovW = st.ovTarget = 0;
        st.ovName = null;
        return true;
      }
      if (!storyCfg || !cine) return false;
      story = s;
      if (o && o.reduced !== undefined) st.reduced = !!o.reduced;
      st.ix = story.channelIndex;
      st.ch = new Float64Array(story.channels.length);
      st.ov = new Float64Array(story.channels.length);
      st.last = new Float64Array(story.channels.length);
      st.carry = new Float64Array(story.channels.length);
      st.pw = 0;
      tween = null;
      manual = false;
      presetName = null;
      scroll.value = scroll.target = 0;
      scroll.dirty = false;
      story.setProfile({ mobile: vp.mobile, aspect: vp.aspect, reduced: st.reduced });
      st.y = st.sy = story.readY(); // start exactly where the page is (reload mid-page: no glide from the top)
      st.ign = st.reduced ? 1 : 0;
      stepStory(0, true);
      onChange();
      return true;
    },
    isStory() {
      return !!story;
    },
    /** prefers-reduced-motion changed: tiny camera amplitude, no smoothing/breathing/flare; lighting still follows scroll. */
    setReduced(flag) {
      st.reduced = !!flag;
      if (!story) return;
      story.setProfile({ mobile: vp.mobile, aspect: vp.aspect, reduced: st.reduced });
      if (st.reduced) api.settle();
    },
    /**
     * One-shot story accents driven by the ugh:* events: "forgiven" (warm light earned + flare), "reset" (replay).
     * Camera position is never set from here; the scroll position stays the only driver of the path.
     */
    accent(name) {
      if (!story) return false;
      if (name === "forgiven") { st.forgiven = true; if (!st.reduced) st.flare = 1; }
      else if (name === "reset") { st.forgiven = false; st.flare = 0; }
      else return false;
      onChange();
      return true;
    },
    /** Diagnostics for tests / the public API. */
    getStory() {
      if (!story) return { mode: "presets" };
      const info = story.getInfo();
      return {
        mode: "scroll",
        y: story.readY(),
        smoothedY: st.sy,
        scene: story.sceneAt(st.sy),
        progress: info.maxScroll > 0 ? st.sy / info.maxScroll : 0,
        ignite: st.ign,
        forgiven: st.forgiven,
        flare: st.flare,
        override: st.ovName,
        overrideWeight: st.ovW,
        reduced: st.reduced,
        maxScroll: info.maxScroll,
        viewportHeight: info.viewportHeight,
        runways: info.runways,
        stops: info.stops
      };
    }
  };
  return api;
}
