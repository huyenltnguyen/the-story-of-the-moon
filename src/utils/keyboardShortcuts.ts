type ShortcutEvent = Pick<
  KeyboardEvent,
  'altKey' | 'ctrlKey' | 'metaKey' | 'target'
>;

/** Browsers and systems own these combinations, such as Cmd+3 or Alt+Left. */
export function hasBrowserModifier(
  event: Pick<KeyboardEvent, 'altKey' | 'ctrlKey' | 'metaKey'>
) {
  return event.altKey || event.ctrlKey || event.metaKey;
}

function isTextEntryTarget(target: EventTarget | null) {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return (
    target.isContentEditable ||
    Boolean(target.closest('input, textarea, select'))
  );
}

/** Whether a shortcut that works anywhere on the page must leave a key alone. */
export function shouldIgnorePageShortcut(event: ShortcutEvent) {
  // Every dialog on the site is modal, so an open one covers the page.
  const isDialogOpen = document.querySelector('dialog[open]') !== null;

  return (
    hasBrowserModifier(event) || isDialogOpen || isTextEntryTarget(event.target)
  );
}

export function isButtonOrLinkTarget(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    Boolean(target.closest('button, a, [role="button"], [role="link"]'))
  );
}
