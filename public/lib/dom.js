// Tiny DOM helpers. Text is always set through textContent (never parsed as markup).
export function el(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** A <button type="button"> with a click handler. */
export function button(label, onClick) {
  const b = el("button", "", label);
  b.type = "button";
  if (onClick) b.addEventListener("click", onClick);
  return b;
}

// Write only on change, so polls do not disturb text selection or make screen
// readers announce the same thing again.
export function setText(node, text) {
  if (node.textContent !== text) node.textContent = text;
}

export function setClass(node, cls) {
  if (node.className !== cls) node.className = cls;
}
