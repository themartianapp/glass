export interface GlassLensOptions {
  /** Width in CSS px of the curved convex meniscus border zone (default: 24). */
  bevelPx?: number;
  /** Peak SVG feDisplacementMap refraction scale (default: 0; set > 0 to enable Chromium SDF bend). */
  refractScale?: number;
  /** Fractional RGB chromatic dispersion split around green (default: 0). */
  dispersion?: number;
  /** Glass index of refraction for Snell's law (default: 1.52). */
  ior?: number;
  /** Enable or pause SVG-SDF lens filters (default: true). */
  enabled?: boolean;
}

export interface GlassLensController {
  scan(): void;
  update(patch?: GlassLensOptions): void;
  destroy(): void;
  opts: Required<GlassLensOptions>;
}

export function roundedRectSDF(x: number, y: number, w: number, h: number, r: number): number;
export function snellMeniscusProfile(t: number, ior?: number): number;
export function buildSDFDisplacementDataURL(
  width: number,
  height: number,
  radius: number,
  bevelPx?: number,
  ior?: number
): string | null;
export function supportsBackdropSVGFilter(): boolean;
export function createGlassLensController(
  root?: ParentNode | Document,
  initialOpts?: GlassLensOptions
): GlassLensController;
