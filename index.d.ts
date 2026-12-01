import type { GlassLensController, GlassLensOptions } from "./lens.js";

export {
  roundedRectSDF,
  snellMeniscusProfile,
  buildSDFDisplacementDataURL,
  supportsBackdropSVGFilter,
  createGlassLensController,
} from "./lens.js";
export type { GlassLensController, GlassLensOptions } from "./lens.js";
export { attachGlassGlint } from "./glint.js";

export interface InitGlassOptions extends GlassLensOptions {
  /** Also attach delegated pointer-tracking glint for `.glass-interactive` (default: false). */
  glint?: boolean;
}

export interface GlassHandle {
  lens: GlassLensController;
  destroy(): void;
}

export function initGlass(root?: ParentNode | Document, options?: InitGlassOptions): GlassHandle;
