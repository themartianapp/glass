/**
 * @themartianapp/glass/lens — Rounded-Rectangle SDF Snell Refraction Engine
 *
 * Generates exact mathematical Signed Distance Field (SDF) convex meniscus
 * displacement maps for `.glass[data-glass-lens]` elements, matching
 * iOS 26 SwiftUI .glassEffect border refraction & subtle chromatic dispersion.
 */

const SVG_NS = "http://www.w3.org/2000/svg";
const MAX_CACHED_FILTERS = 64;

/** Rounded-rectangle signed distance (negative inside, 0 on border). */
export function roundedRectSDF(x, y, w, h, r) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(Math.max(0, r), hw, hh);
  const bx = hw - cr;
  const by = hh - cr;
  const qx = Math.abs(x - hw) - bx;
  const qy = Math.abs(y - hh) - by;
  const ox = Math.max(qx, 0);
  const oy = Math.max(qy, 0);
  return Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - cr;
}

/**
 * Compute convex meniscus Snell deflection magnitude in [0, 1] for normalized
 * inward distance t = d / bevelPx (0 at outer rim, 1 at flat glass interior).
 */
export function snellMeniscusProfile(t, ior = 1.52) {
  if (!Number.isFinite(t) || t >= 1) return 0;
  const safeIor = Number.isFinite(ior) && ior > 1.01 ? ior : 1.52;
  const tc = Math.max(0.012, Math.min(1, t));
  const u = 1 - tc;
  const u3 = u * u * u;
  const u4 = u3 * u;
  const denom = Math.pow(Math.max(0.014, 1 - u4), 0.75);
  const slope = Math.min(7.0, (u3 / denom) * 0.88);
  const theta1 = Math.atan(slope);
  const sinT2 = Math.min(0.999, Math.sin(theta1) / safeIor);
  const theta2 = Math.asin(sinT2);
  const rimEdge = Math.min(1, tc / 0.07);
  const raw = Math.sin(theta1 - theta2) * Math.pow(u, 0.42) * (0.68 + 0.32 * rimEdge);
  return Math.max(0, Math.min(1, raw / 0.41));
}

/**
 * Generate a rounded-rect SDF displacement map as a PNG data URI.
 * Returns null if Canvas2D is unavailable (e.g. SSR / headless test DOM).
 */
export function buildSDFDisplacementDataURL(width, height, radius, bevelPx = 20, ior = 1.52) {
  if (typeof document === "undefined") return null;
  const w = Math.max(12, Math.round(width));
  const h = Math.max(12, Math.round(height));
  const r = Math.min(Math.max(0, radius), w * 0.5, h * 0.5);
  const bevel = Math.min(Math.max(4, bevelPx), Math.min(w, h) * 0.48);

  const canvas = document.createElement("canvas");
  if (!canvas || typeof canvas.getContext !== "function") return null;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx || typeof ctx.createImageData !== "function") return null;

  const img = ctx.createImageData(w, h);
  const data = img.data;
  const eps = 0.75;

  for (let y = 0; y < h; y++) {
    const py = y + 0.5;
    for (let x = 0; x < w; x++) {
      const px = x + 0.5;
      const idx = (y * w + x) * 4;
      const d = -roundedRectSDF(px, py, w, h, r);

      if (d <= 0 || d >= bevel) {
        data[idx] = 128;
        data[idx + 1] = 128;
        data[idx + 2] = 128;
        data[idx + 3] = 255;
        continue;
      }

      const gx = roundedRectSDF(px + eps, py, w, h, r) - roundedRectSDF(px - eps, py, w, h, r);
      const gy = roundedRectSDF(px, py + eps, w, h, r) - roundedRectSDF(px, py - eps, w, h, r);
      const gl = Math.hypot(gx, gy) || 1;
      const nx = -gx / gl;
      const ny = -gy / gl;

      const mag = snellMeniscusProfile(d / bevel, ior);
      data[idx] = Math.max(0, Math.min(255, Math.round(128 + nx * mag * 127)));
      data[idx + 1] = Math.max(0, Math.min(255, Math.round(128 + ny * mag * 127)));
      data[idx + 2] = 128;
      data[idx + 3] = 255;
    }
  }

  ctx.putImageData(img, 0, 0);
  return canvas.toDataURL("image/png");
}

function makeSVGEl(tag, attrs = {}) {
  const el = document.createElementNS(SVG_NS, tag);
  for (const [k, v] of Object.entries(attrs)) {
    el.setAttribute(k, String(v));
  }
  return el;
}

function createSDFFilterElement(id, width, height, mapDataURL, scale, dispersion) {
  const filter = makeSVGEl("filter", {
    id,
    x: 0,
    y: 0,
    width,
    height,
    filterUnits: "userSpaceOnUse",
    primitiveUnits: "userSpaceOnUse",
    "color-interpolation-filters": "sRGB",
  });

  filter.appendChild(
    makeSVGEl("feImage", {
      href: mapDataURL,
      x: 0,
      y: 0,
      width,
      height,
      preserveAspectRatio: "none",
      result: "sdfMap",
    })
  );

  if (dispersion > 0.005 && scale > 0.5) {
    const sR = +(scale * (1 - dispersion)).toFixed(2);
    const sG = +scale.toFixed(2);
    const sB = +(scale * (1 + dispersion)).toFixed(2);

    filter.appendChild(makeSVGEl("feDisplacementMap", {
      in: "SourceGraphic", in2: "sdfMap", scale: sR,
      xChannelSelector: "R", yChannelSelector: "G", result: "dR",
    }));
    filter.appendChild(makeSVGEl("feColorMatrix", {
      in: "dR", type: "matrix",
      values: "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "cR",
    }));

    filter.appendChild(makeSVGEl("feDisplacementMap", {
      in: "SourceGraphic", in2: "sdfMap", scale: sG,
      xChannelSelector: "R", yChannelSelector: "G", result: "dG",
    }));
    filter.appendChild(makeSVGEl("feColorMatrix", {
      in: "dG", type: "matrix",
      values: "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0", result: "cG",
    }));

    filter.appendChild(makeSVGEl("feDisplacementMap", {
      in: "SourceGraphic", in2: "sdfMap", scale: sB,
      xChannelSelector: "R", yChannelSelector: "G", result: "dB",
    }));
    filter.appendChild(makeSVGEl("feColorMatrix", {
      in: "dB", type: "matrix",
      values: "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0", result: "cB",
    }));

    filter.appendChild(makeSVGEl("feBlend", {
      in: "cR", in2: "cG", mode: "screen", result: "cRG",
    }));
    filter.appendChild(makeSVGEl("feBlend", {
      in: "cRG", in2: "cB", mode: "screen", result: "out",
    }));
  } else {
    filter.appendChild(makeSVGEl("feDisplacementMap", {
      in: "SourceGraphic", in2: "sdfMap", scale: +scale.toFixed(2),
      xChannelSelector: "R", yChannelSelector: "G", result: "out",
    }));
  }

  return filter;
}

/** Detect Chromium/Blink engine (which supports `backdrop-filter: url(#...)`). */
export function supportsBackdropSVGFilter() {
  if (typeof navigator === "undefined") return false;
  const ua = navigator.userAgent || "";
  const isChromium = /Chrome|Chromium|Edg\//.test(ua) && !/OPR/.test(ua);
  const isWebKitOnly = /Safari/.test(ua) && !/Chrome|Chromium|Edg\//.test(ua);
  const isFirefox = /Firefox/.test(ua);
  return isChromium && !isWebKitOnly && !isFirefox;
}

/**
 * Attach automatic SDF Snell lens filters to `.glass[data-glass-lens]` elements
 * inside `root`, automatically tracking both resize and dynamic DOM mounts.
 */
export function createGlassLensController(root, initialOpts = {}) {
  const opts = {
    bevelPx: 20,
    refractScale: 38,
    dispersion: 0.16,
    ior: 1.52,
    enabled: true,
    ...initialOpts,
  };

  const noop = { scan() {}, update(patch = {}) { Object.assign(opts, patch); }, destroy() {}, opts };
  if (typeof document === "undefined" || !document.body || typeof document.createElementNS !== "function") {
    return noop;
  }
  const targetRoot = root ?? document;
  if (!targetRoot || typeof targetRoot.querySelectorAll !== "function") return noop;

  let svgHost = document.getElementById("martian-glass-lens-svg");
  if (!svgHost) {
    svgHost = makeSVGEl("svg", { id: "martian-glass-lens-svg", "aria-hidden": "true" });
    svgHost.style.cssText =
      "position:fixed;width:0;height:0;overflow:hidden;pointer-events:none;z-index:-1;";
    svgHost.appendChild(makeSVGEl("defs"));
    document.body.appendChild(svgHost);
  }
  const defs = svgHost.querySelector("defs");
  if (!defs) return noop;

  const filterCache = new Map();
  let filterSeq = 0;
  const elements = new Set();

  function getOrCreateFilterId(w, h, r) {
    const rw = Math.max(12, Math.round(w));
    const rh = Math.max(12, Math.round(h));
    const rr = Math.round(Math.min(r, rw * 0.5, rh * 0.5));
    const effBevel = Math.round(Math.min(opts.bevelPx, Math.min(rw, rh) * 0.42));
    const effScale = +(opts.refractScale * Math.min(1, Math.min(rw, rh) / 76)).toFixed(1);
    const key = `${rw}x${rh}r${rr}b${effBevel}s${effScale}d${opts.dispersion}`;
    if (filterCache.has(key)) return filterCache.get(key);

    if (filterCache.size >= MAX_CACHED_FILTERS) {
      const oldestKey = filterCache.keys().next().value;
      const oldestId = filterCache.get(oldestKey);
      filterCache.delete(oldestKey);
      const oldNode = oldestId ? document.getElementById(oldestId) : null;
      if (oldNode && oldNode.parentNode === defs) defs.removeChild(oldNode);
    }

    const mapURL = buildSDFDisplacementDataURL(rw, rh, rr, effBevel, opts.ior);
    if (!mapURL) return null;

    const id = `mg-sdf-${++filterSeq}`;
    defs.appendChild(createSDFFilterElement(id, rw, rh, mapURL, effScale, opts.dispersion));
    filterCache.set(key, id);
    return id;
  }

  function clearElement(el) {
    el.removeAttribute("data-glass-lens-active");
    el.style.removeProperty("--glass-lens-url");
  }

  function applyToElement(el) {
    if (!opts.enabled || !supportsBackdropSVGFilter() || opts.refractScale <= 0) {
      clearElement(el);
      return;
    }
    if (typeof el.getBoundingClientRect !== "function" || typeof getComputedStyle !== "function") {
      clearElement(el);
      return;
    }
    const rect = el.getBoundingClientRect();
    if (rect.width < 12 || rect.height < 12) return;
    const cs = getComputedStyle(el);
    const br = parseFloat(cs.borderTopLeftRadius) || 0;
    const id = getOrCreateFilterId(rect.width, rect.height, br);
    if (!id) {
      clearElement(el);
      return;
    }
    el.style.setProperty("--glass-lens-url", `url(#${id})`);
    el.setAttribute("data-glass-lens-active", "true");
  }

  const ro = typeof ResizeObserver !== "undefined"
    ? new ResizeObserver((entries) => {
        for (const entry of entries) applyToElement(entry.target);
      })
    : null;

  function observeEl(el) {
    if (!elements.has(el)) {
      elements.add(el);
      ro?.observe(el);
    }
    applyToElement(el);
  }

  function scan() {
    for (const el of Array.from(elements)) {
      if (!el.isConnected) {
        ro?.unobserve(el);
        elements.delete(el);
      }
    }
    const nodes = targetRoot.querySelectorAll(".glass[data-glass-lens]");
    nodes.forEach(observeEl);
  }

  let mo = null;
  if (typeof MutationObserver !== "undefined") {
    const observeNode = targetRoot === document ? document.body : targetRoot;
    if (observeNode) {
      mo = new MutationObserver((mutations) => {
        let dirty = false;
        for (const m of mutations) {
          if (m.type === "attributes") {
            dirty = true;
            break;
          }
          if (m.addedNodes.length > 0 || m.removedNodes.length > 0) {
            dirty = true;
            break;
          }
        }
        if (dirty) scan();
      });
      mo.observe(observeNode, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["class", "data-glass-lens"],
      });
    }
  }

  function update(patch = {}) {
    Object.assign(opts, patch);
    defs.innerHTML = "";
    filterCache.clear();
    elements.forEach(applyToElement);
  }

  function destroy() {
    mo?.disconnect();
    ro?.disconnect();
    elements.forEach(clearElement);
    elements.clear();
  }

  scan();
  return { scan, update, destroy, opts };
}
