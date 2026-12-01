import { describe, expect, test } from "bun:test";
import {
  roundedRectSDF,
  snellMeniscusProfile,
  buildSDFDisplacementDataURL,
  supportsBackdropSVGFilter,
  createGlassLensController,
  attachGlassGlint,
  initGlass,
} from "../index.js";

function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

describe("roundedRectSDF", () => {
  test("is negative inside, zero on straight edges, and positive outside", () => {
    expect(roundedRectSDF(50, 20, 100, 40, 20)).toBeLessThan(0);
    expect(roundedRectSDF(50, 0, 100, 40, 20)).toBeCloseTo(0, 6);
    expect(roundedRectSDF(50, 40, 100, 40, 20)).toBeCloseTo(0, 6);
    expect(roundedRectSDF(0, 20, 100, 40, 20)).toBeCloseTo(0, 6);
    expect(roundedRectSDF(100, 20, 100, 40, 20)).toBeCloseTo(0, 6);
    expect(roundedRectSDF(0, 0, 100, 40, 20)).toBeGreaterThan(0);
  });

  test("clamps excessive corner radius to a valid capsule", () => {
    expect(roundedRectSDF(50, 20, 100, 40, 9999)).toBeCloseTo(-20, 6);
    expect(roundedRectSDF(50, 0, 100, 40, 9999)).toBeCloseTo(0, 6);
  });
});

describe("snellMeniscusProfile", () => {
  test("vanishes strictly in the flat glass interior (t >= 1) and stays bounded in [0, 1]", () => {
    expect(snellMeniscusProfile(1)).toBe(0);
    expect(snellMeniscusProfile(1.5)).toBe(0);
    expect(snellMeniscusProfile(NaN)).toBe(0);
    expect(snellMeniscusProfile(Infinity)).toBe(0);
    expect(snellMeniscusProfile(0.2)).toBeGreaterThan(0);
    expect(snellMeniscusProfile(0.2)).toBeLessThanOrEqual(1);
    expect(snellMeniscusProfile(0.0)).toBeGreaterThan(0);
    expect(snellMeniscusProfile(0.0)).toBeLessThanOrEqual(1);
  });

  test("deterministic 300-case seeded property/fuzz pass on SDF & Snell profile", () => {
    const rng = mulberry32(0x20261201);
    const start = performance.now();
    for (let i = 0; i < 300; i++) {
      const w = 1 + rng() * 1200;
      const h = 1 + rng() * 600;
      const r = -10 + rng() * 1000;
      const x = -50 + rng() * (w + 100);
      const y = -50 + rng() * (h + 100);

      const s1 = roundedRectSDF(x, y, w, h, r);
      const sMirrorX = roundedRectSDF(w - x, y, w, h, r);
      const sMirrorY = roundedRectSDF(x, h - y, w, h, r);
      expect(Number.isFinite(s1)).toBe(true);
      expect(Math.abs(s1 - sMirrorX)).toBeLessThan(1e-9);
      expect(Math.abs(s1 - sMirrorY)).toBeLessThan(1e-9);

      const t = -0.25 + rng() * 1.6;
      const ior = 0.5 + rng() * 2.5;
      const m = snellMeniscusProfile(t, ior);
      expect(Number.isFinite(m)).toBe(true);
      expect(m).toBeGreaterThanOrEqual(0);
      expect(m).toBeLessThanOrEqual(1);
      if (t >= 1) expect(m).toBe(0);
    }
    expect(performance.now() - start).toBeLessThan(1000);
  });
});

describe("SSR and headless DOM safety", () => {
  test("uses v0.1.1 tuned defaults and does not throw without browser globals", () => {
    expect(supportsBackdropSVGFilter()).toBe(false);
    expect(buildSDFDisplacementDataURL(100, 44, 22)).toBeNull();
    const ctrl = createGlassLensController();
    expect(ctrl.opts.bevelPx).toBe(24);
    expect(ctrl.opts.refractScale).toBe(0);
    expect(ctrl.opts.dispersion).toBe(0);
    ctrl.scan();
    ctrl.update({ refractScale: 24 });
    ctrl.destroy();
    const detach = attachGlassGlint();
    detach();
    const handle = initGlass(undefined, { glint: true });
    handle.destroy();
  });
});
