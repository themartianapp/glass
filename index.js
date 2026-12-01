import { createGlassLensController } from "./lens.js";
import { attachGlassGlint } from "./glint.js";

export {
  roundedRectSDF,
  snellMeniscusProfile,
  buildSDFDisplacementDataURL,
  supportsBackdropSVGFilter,
  createGlassLensController,
} from "./lens.js";
export { attachGlassGlint } from "./glint.js";

/**
 * One-call bootstrap for `@themartianapp/glass`: wires the automatic
 * SDF border-refraction lens controller and optional delegated pointer glint.
 */
export function initGlass(root, options = {}) {
  const { glint = false, ...lensOpts } = options;
  const lens = createGlassLensController(root, lensOpts);
  const detachGlint = glint ? attachGlassGlint(root) : () => {};
  return {
    lens,
    destroy() {
      detachGlint();
      lens.destroy();
    },
  };
}
