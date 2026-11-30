/**
 * Focus an element that is not a control, such as a settings row or a task, because a search or a deep link points at it.
 * It is focusable and marked `data-highlight` only until focus leaves it. A permanent `tabindex="-1"` would make every
 * click inside it focus the container (WKWebView does not focus buttons on click), which drew a ring on each press.
 */
export function focusFromScript(element: HTMLElement, options?: FocusOptions): void {
  element.tabIndex = -1;
  element.dataset.highlight = "";
  element.addEventListener(
    "blur",
    () => {
      element.removeAttribute("tabindex");
      delete element.dataset.highlight;
    },
    { once: true },
  );
  element.focus(options);
}
