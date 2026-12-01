/**
 * @themartianapp/glass/glint — Delegated pointer-tracking specular glint
 * for `.glass-interactive` surfaces (zero per-element listeners).
 */

export function attachGlassGlint(root) {
  const targetRoot = root ?? (typeof document !== "undefined" ? document : null);
  if (!targetRoot || typeof targetRoot.addEventListener !== "function") {
    return () => {};
  }

  const onMove = (event) => {
    const target =
      typeof Element !== "undefined" && event.target instanceof Element
        ? event.target.closest(".glass-interactive")
        : null;
    if (!target || typeof target.getBoundingClientRect !== "function") return;
    const rect = target.getBoundingClientRect();
    target.style.setProperty("--gx", `${Math.round(event.clientX - rect.left)}px`);
    target.style.setProperty("--gy", `${Math.round(event.clientY - rect.top)}px`);
  };

  targetRoot.addEventListener("pointermove", onMove, { passive: true });
  return () => {
    targetRoot.removeEventListener("pointermove", onMove);
  };
}
