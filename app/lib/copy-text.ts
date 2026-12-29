// Answers at once, and works where the Clipboard API is turned off (some embedded browsers).
function copyWithCommand(text: string) {
  const field = document.createElement("textarea");
  field.value = text;
  field.readOnly = true;
  field.style.cssText = "position: fixed; inset: 0 auto auto 0; opacity: 0";
  // Next to the focused element: an open pop-up may not let go of the focus.
  (document.activeElement?.parentElement ?? document.body).append(field);
  const focused = document.activeElement;
  field.select();
  let copied = false;
  try {
    copied = document.execCommand("copy");
  } catch {
    copied = false;
  }
  field.remove();
  if (focused instanceof HTMLElement) focused.focus({ preventScroll: true });
  return copied;
}

/** Copies during a click that also opens a new tab, while this page still has the focus. */
export async function copyBeforeLeaving(text: string) {
  if (copyWithCommand(text)) return true;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    return false;
  }
}
