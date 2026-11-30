/** Mark an element that a search or a deep link points at. CSS draws a short tint from `data-highlight`; the mark goes
 * when that animation ends, so a later visit tints it again. */
export function markFound(element: HTMLElement): void {
  delete element.dataset.highlight;
  // Read layout so removing and re-adding the attribute restarts the animation.
  void element.offsetWidth;
  element.dataset.highlight = "";
  element.addEventListener("animationend", () => delete element.dataset.highlight, { once: true });
}

/** Focus a control from script without the keyboard ring: the user clicked a search result, they did not tab here. */
export function focusQuietly(element: HTMLElement, options?: FocusOptions): void {
  element.focus({ ...options, focusVisible: false } as FocusOptions);
}

/**
 * Focus an element that is not a control, such as a settings row or a task, because a search or a deep link points at it.
 * It is focusable only until focus leaves it. A permanent `tabindex="-1"` would make every click inside it focus the
 * container (WKWebView does not focus buttons on click).
 */
export function focusFromScript(element: HTMLElement, options?: FocusOptions): void {
  element.tabIndex = -1;
  element.addEventListener("blur", () => element.removeAttribute("tabindex"), { once: true });
  markFound(element);
  focusQuietly(element, options);
}
