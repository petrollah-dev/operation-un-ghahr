/**
 * environment.js — static depth set: a faint warm gradient backdrop and a few
 * translucent panels with hairline frames. Nothing here animates; the panels
 * only catch the key/rim light. The canvas is transparent, so the CSS
 * `.ambient` gradient (mood-driven by the DOM layer) still shows through.
 *
 * Phase 02: a few hairline "prop" frames at different depths (parallax cues) and
 * `setPose({spread, glow})`, which the camera director calls while a scene
 * transition runs. Nothing animates on its own.
 *
 * Phase 02B (cfg.story): a flight corridor of hairline gates, a faint floor grid, three
 * "evidence" frames that light up with scroll (pose.ev), success halo rings (pose.halo) and a
 * ghost dock for the Phase 03 phone (pose.dock). All static geometry; the camera moves through it.
 */
import * as THREE from "./three-import.js";

function makeGradientTexture(cfg, colors) {
  const size = cfg.textureSize;
  const c = document.createElement("canvas");
  c.width = c.height = size;
  const ctx = c.getContext("2d");
  if (!ctx) return null;

  const top = ctx.createRadialGradient(size * 0.5, 0, 0, size * 0.5, 0, size * 0.9);
  top.addColorStop(0, "rgba(" + colors.goldRgb + ",0.38)");
  top.addColorStop(1, "rgba(" + colors.goldRgb + ",0)");
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, size, size);

  const ember = ctx.createRadialGradient(size * 0.1, size, 0, size * 0.1, size, size * 0.8);
  ember.addColorStop(0, "rgba(" + colors.emberRgb + ",0.16)");
  ember.addColorStop(1, "rgba(" + colors.emberRgb + ",0)");
  ctx.fillStyle = ember;
  ctx.fillRect(0, 0, size, size);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createEnvironment(cfg, colors) {
  const group = new THREE.Group();
  group.name = "ugh3d-environment";

  /* Backdrop ---------------------------------------------------------- */
  let backdrop = null;
  const tex = makeGradientTexture(cfg.backdrop, colors);
  if (tex) {
    backdrop = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: cfg.backdrop.opacity,
        depthWrite: false,
        fog: false
      })
    );
    backdrop.position.z = cfg.backdrop.z;
    backdrop.renderOrder = -1;
    group.add(backdrop);
  }

  /* Panels ------------------------------------------------------------ */
  const panels = cfg.panels.map((p) => {
    const geo = new THREE.PlaneGeometry(p.w, p.h);
    const mesh = new THREE.Mesh(
      geo,
      new THREE.MeshStandardMaterial({
        color: colors.gold,
        metalness: cfg.panelMaterial.metalness,
        roughness: cfg.panelMaterial.roughness,
        transparent: true,
        opacity: p.opacity,
        side: THREE.DoubleSide,
        depthWrite: false
      })
    );
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.y = p.ry;

    const frame = new THREE.LineSegments(
      new THREE.EdgesGeometry(geo),
      new THREE.LineBasicMaterial({
        color: colors.goldSoft,
        transparent: true,
        opacity: cfg.frameOpacity,
        depthWrite: false
      })
    );
    mesh.add(frame);
    group.add(mesh);
    return { mesh, frame, baseX: p.x, baseOpacity: p.opacity, baseFrame: cfg.frameOpacity };
  });

  /* Props (Phase 02): hairline frames only, laid out per viewport ----------- */
  const propCfg = cfg.props && cfg.props.enabled ? cfg.props.items : [];
  const unitPlane = propCfg.length ? new THREE.PlaneGeometry(1, 1) : null;
  const unitEdges = unitPlane ? new THREE.EdgesGeometry(unitPlane) : null;
  if (unitPlane) unitPlane.dispose(); // EdgesGeometry holds its own copy of the data
  const props = propCfg.map((p) => {
    const line = new THREE.LineSegments(
      unitEdges,
      new THREE.LineBasicMaterial({
        color: colors.goldSoft,
        transparent: true,
        opacity: p.opacity,
        depthWrite: false
      })
    );
    line.position.set(0, p.y, p.z);
    line.rotation.y = p.ry;
    line.scale.set(1, p.h, 1);
    group.add(line);
    return { line, cfg: p, halfW: 1 };
  });

  /* Story set (Phase 02B) -------------------------------------------------- */
  const sc = cfg.story || null;
  const cIvory = new THREE.Color(colors.ivory);
  const cGold = new THREE.Color(colors.gold);
  let gates = [];
  let evCards = [];
  let rings = [];
  let grid = null;
  let dock = null;
  let haloGroup = null;
  if (sc) {
    const unit = new THREE.PlaneGeometry(1, 1);
    const unitFrame = new THREE.EdgesGeometry(unit);
    unit.dispose();
    const lineMat = (opacity) => new THREE.LineBasicMaterial({ color: colors.goldSoft, transparent: true, opacity: opacity, depthWrite: false });

    gates = sc.gates.map((g) => {
      const line = new THREE.LineSegments(unitFrame, lineMat(g.opacity));
      line.position.set(g.x, g.y, g.z);
      line.rotation.y = g.ry;
      line.scale.set(g.w, g.h, 1);
      group.add(line);
      return { line, base: g.opacity };
    });

    // floor grid: one LineSegments, positions written once
    const gc = sc.grid;
    const xLines = Math.floor((gc.halfX * 2) / gc.step) + 1;
    const zLines = Math.floor((gc.zNear - gc.zFar) / gc.step) + 1;
    const pts = new Float32Array((xLines + zLines) * 6);
    let o = 0;
    for (let i = 0; i < xLines; i++) {
      const x = -gc.halfX + i * gc.step;
      pts[o++] = x; pts[o++] = gc.y; pts[o++] = gc.zFar;
      pts[o++] = x; pts[o++] = gc.y; pts[o++] = gc.zNear;
    }
    for (let j = 0; j < zLines; j++) {
      const z = gc.zFar + j * gc.step;
      pts[o++] = -gc.halfX; pts[o++] = gc.y; pts[o++] = z;
      pts[o++] = gc.halfX; pts[o++] = gc.y; pts[o++] = z;
    }
    const gridGeo = new THREE.BufferGeometry();
    gridGeo.setAttribute("position", new THREE.BufferAttribute(pts, 3));
    grid = new THREE.LineSegments(gridGeo, new THREE.LineBasicMaterial({ color: colors.ivory, transparent: true, opacity: gc.opacity, depthWrite: false }));
    grid.name = "ugh3d-grid";
    grid.frustumCulled = false;
    group.add(grid);

    // evidence frames: faint fill + hairline, lit by pose.ev
    evCards = sc.evidence.map((e) => {
      const geo = new THREE.PlaneGeometry(e.w, e.h);
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: colors.gold, transparent: true, opacity: 0, side: THREE.DoubleSide, depthWrite: false }));
      mesh.position.set(e.x, e.y, e.z);
      mesh.rotation.y = e.ry;
      const frame = new THREE.LineSegments(new THREE.EdgesGeometry(geo), new THREE.LineBasicMaterial({ color: colors.goldSoft, transparent: true, opacity: 0, depthWrite: false }));
      mesh.add(frame);
      group.add(mesh);
      return { mesh, frame, baseX: e.x };
    });

    // halo: concentric circles opening behind the phone dock on success
    const hc = sc.halo;
    haloGroup = new THREE.Group();
    haloGroup.position.set(0, hc.y, hc.z);
    rings = hc.radii.map((rad) => {
      const seg = hc.segments;
      const arr = new Float32Array(seg * 6);
      for (let i = 0; i < seg; i++) {
        const a0 = (i / seg) * Math.PI * 2;
        const a1 = ((i + 1) / seg) * Math.PI * 2;
        arr[i * 6] = Math.cos(a0) * rad; arr[i * 6 + 1] = Math.sin(a0) * rad; arr[i * 6 + 2] = 0;
        arr[i * 6 + 3] = Math.cos(a1) * rad; arr[i * 6 + 4] = Math.sin(a1) * rad; arr[i * 6 + 5] = 0;
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute("position", new THREE.BufferAttribute(arr, 3));
      const ring = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: colors.goldSoft, transparent: true, opacity: 0, depthWrite: false }));
      ring.frustumCulled = false;
      haloGroup.add(ring);
      return ring;
    });
    group.add(haloGroup);

    // dock: where the Phase 03 phone will appear (hairline + a trace of fill)
    const dc = sc.dock;
    const dockLine = new THREE.LineSegments(unitFrame, lineMat(0));
    const dockFill = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: colors.gold, transparent: true, opacity: 0, depthWrite: false }));
    dockLine.position.set(dc.x, dc.y, dc.z);
    dockLine.scale.set(dc.w, dc.h, 1);
    dockFill.position.set(dc.x, dc.y, dc.z - 0.01);
    dockFill.scale.set(dc.w, dc.h, 1);
    group.add(dockLine, dockFill);
    dock = { line: dockLine, fill: dockFill };
  }

  const smoothstep = (a, b, v) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };

  let layoutScale = 1;
  const pose = { spread: 1, glow: 1 };

  function placePanels() {
    panels.forEach((p) => { p.mesh.position.x = p.baseX * layoutScale * pose.spread; });
  }

  function placeProps() {
    props.forEach((pr) => {
      const fx = Math.max(-1.05, Math.min(1.05, pr.cfg.fx * pose.spread));
      pr.line.position.x = fx * pr.halfW;
      pr.line.scale.x = Math.max(0.01, pr.cfg.fw * 2 * pr.halfW);
    });
  }

  /**
   * Depth-set emphasis for the current scene (called by the camera director while
   * it moves). spread scales the sideways layout, glow scales opacity.
   * @param {{spread:number, glow:number}} next
   */
  function setPose(next) {
    if (!next) return;
    pose.spread = next.spread;
    pose.glow = next.glow;
    placePanels();
    placeProps();
    const g = pose.glow;
    panels.forEach((p) => {
      p.mesh.material.opacity = Math.min(1, p.baseOpacity * g);
      p.frame.material.opacity = Math.min(1, p.baseFrame * g);
    });
    props.forEach((pr) => { pr.line.material.opacity = Math.min(1, pr.cfg.opacity * g); });

    if (!sc) return;
    // Phase 02B channels (absent in legacy preset poses -> neutral defaults)
    const warm = next.warm === undefined ? 0.2 : next.warm;
    const ev = next.ev === undefined ? 0 : next.ev;
    const halo = Math.min(1.4, Math.max(0, next.halo === undefined ? 0 : next.halo));
    const dk = Math.min(1, Math.max(0, next.dock === undefined ? 0 : next.dock));

    gates.forEach((gt) => { gt.line.material.opacity = Math.min(1, gt.base * g); });
    grid.material.opacity = Math.min(1, sc.grid.opacity * (0.7 + 0.3 * g));
    grid.material.color.copy(cIvory).lerp(cGold, Math.min(1, warm));
    if (backdrop) backdrop.material.opacity = Math.min(1, cfg.backdrop.opacity * (0.75 + 0.5 * Math.min(1, warm)));

    evCards.forEach((c, i) => {
      const lit = smoothstep(i - 0.25, i + 0.75, ev);
      c.mesh.material.opacity = sc.evidenceFill * lit;
      c.frame.material.opacity = Math.min(1, sc.evidenceFrame * (0.14 + 0.86 * lit) * Math.min(1.2, g));
      c.mesh.position.x = c.baseX * layoutScale * pose.spread;
    });

    rings.forEach((ring, i) => {
      ring.material.opacity = Math.min(1, sc.halo.opacity * halo * (1 - i * 0.22));
      const sz = 0.55 + 0.45 * Math.min(1, halo) + i * 0.0;
      ring.scale.set(sz, sz, 1);
    });
    dock.line.material.opacity = sc.dock.opacity * dk;
    dock.fill.material.opacity = 0.05 * dk;
  }

  /**
   * Fit to the current camera/viewport. Called by the world on resize.
   * @param {{aspect:number, fov:number, cameraZ:number, homeDistance?:number}} view
   *   cameraZ sizes the backdrop (use the farthest camera z); homeDistance is the
   *   camera distance used to turn prop fractions into world units.
   */
  function setView(view) {
    const layout = cfg.layout;
    layoutScale = Math.min(1, Math.max(layout.minScale, view.aspect / layout.referenceAspect));
    placePanels();

    const tanHalf = Math.tan((view.fov * Math.PI) / 360);
    const home = view.homeDistance || view.cameraZ;
    props.forEach((pr) => { pr.halfW = tanHalf * Math.max(0.5, home - pr.cfg.z) * view.aspect; });
    placeProps();

    if (backdrop) {
      const dist = view.cameraZ - cfg.backdrop.z;
      const h = 2 * Math.tan((view.fov * Math.PI) / 360) * dist * cfg.backdrop.viewMargin;
      backdrop.scale.set(h * view.aspect, h, 1);
    }
  }

  return { group, setView, setPose };
}
