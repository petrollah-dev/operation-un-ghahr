/**
 * lighting.js — restrained cinematic rig: soft hemisphere base, warm key,
 * cool-ivory rim. No shadows, no per-frame work of its own.
 *
 * Phase 02B: `setMood({warm, key})` is called by the world while the camera moves.
 * `warm` blends the key light from a cool investigation tone to the warm gold of the
 * success scenes; `key` scales the intensities (dark opening -> bright success).
 */
import * as THREE from "./three-import.js";

export function createLighting(cfg) {
  const group = new THREE.Group();
  group.name = "ugh3d-lighting";

  const hemi = new THREE.HemisphereLight(cfg.hemisphere.sky, cfg.hemisphere.ground, cfg.hemisphere.intensity);

  const key = new THREE.DirectionalLight(cfg.key.color, cfg.key.intensity);
  key.position.set(cfg.key.position.x, cfg.key.position.y, cfg.key.position.z);

  const rim = new THREE.DirectionalLight(cfg.rim.color, cfg.rim.intensity);
  rim.position.set(cfg.rim.position.x, cfg.rim.position.y, cfg.rim.position.z);

  group.add(hemi, key, rim);

  const keyCool = new THREE.Color(cfg.key.coolColor !== undefined ? cfg.key.coolColor : cfg.key.color);
  const keyWarm = new THREE.Color(cfg.key.color);
  const skyCool = new THREE.Color(cfg.hemisphere.coolSky !== undefined ? cfg.hemisphere.coolSky : cfg.hemisphere.sky);
  const skyBase = new THREE.Color(cfg.hemisphere.sky);
  const skyWarm = new THREE.Color(cfg.hemisphere.warmSky !== undefined ? cfg.hemisphere.warmSky : cfg.hemisphere.sky);

  /** @param {{warm?: number, key?: number}} m warm 0..1, key = intensity multiplier */
  function setMood(m) {
    const warm = Math.min(1, Math.max(0, m.warm === undefined ? 0.5 : m.warm));
    const k = Math.max(0, m.key === undefined ? 1 : m.key);
    // warm 0 -> cool, 0.5 -> the Phase 01 colours, 1 -> fully warm
    if (warm < 0.5) {
      key.color.copy(keyCool).lerp(keyWarm, warm * 2);
      hemi.color.copy(skyCool).lerp(skyBase, warm * 2);
    } else {
      key.color.copy(keyWarm);
      hemi.color.copy(skyBase).lerp(skyWarm, (warm - 0.5) * 2);
    }
    key.intensity = cfg.key.intensity * k;
    rim.intensity = cfg.rim.intensity * (0.6 + 0.4 * k);
    hemi.intensity = cfg.hemisphere.intensity * (0.55 + 0.45 * k);
  }

  return { group, lights: { hemi, key, rim }, setMood };
}
