import {
  useEffect,
  useRef,
  type KeyboardEvent as ReactKeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type RefObject,
} from 'react';

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

function getFocusableElements(container: HTMLElement) {
  return Array.from(
    container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
  ).filter((element) => element.getAttribute('aria-hidden') !== 'true');
}

type Options = {
  isOpen: boolean;
  onClose: () => void;
  /** The button that opens the dialog. Gets focus back when nothing else had it. */
  triggerRef: RefObject<HTMLElement | null>;
  /** Element inside the dialog that gets focus on open. Defaults to the close button. */
  initialFocusRef?: RefObject<HTMLElement | null>;
};

/**
 * Drives a native <dialog> as a modal: shows/closes it in step with `isOpen`,
 * focuses `initialFocusRef` or the close button on open, returns focus on close
 * to the element that had it, traps Tab focus, and closes on backdrop click.
 * Spread `dialogProps` onto the <dialog> and wire `dialogRef`/`closeButtonRef`
 * to the element and its close button.
 */
export function useModalDialog({
  isOpen,
  onClose,
  triggerRef,
  initialFocusRef,
}: Options) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement | null>(null);
  const openerRef = useRef<Element | null>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    if (!isOpen) return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    openerRef.current = document.activeElement;

    function handleCancel() {
      onCloseRef.current();
    }

    const root = document.documentElement;
    // html is the viewport scroll container in this app because globals.css sets
    // overflow-x: clip on html. Locking body would not prevent viewport scroll here.
    // Its scrollbar-gutter keeps the scrollbar's space, so nothing shifts.
    const previousOverflowY = root.style.overflowY;
    root.style.overflowY = 'hidden';

    dialog.addEventListener('cancel', handleCancel);

    if (!dialog.open) {
      dialog.showModal();
    }

    (initialFocusRef ?? closeButtonRef).current?.focus();

    return () => {
      dialog.removeEventListener('cancel', handleCancel);

      if (dialog.open) {
        dialog.close();
      }

      root.style.overflowY = previousOverflowY;
    };
  }, [isOpen, initialFocusRef]);

  useEffect(() => {
    const opener = openerRef.current;
    if (isOpen || !opener) return;

    const trigger = triggerRef.current;
    // An element around the trigger did not open the dialog. It is the body when
    // nothing had focus, or in Safari, where clicking a button does not focus it,
    // a focusable container of the trigger.
    const hadFocus =
      opener instanceof HTMLElement &&
      opener.isConnected &&
      !opener.contains(trigger);

    // The reader may have scrolled away from the element since focusing it.
    (hadFocus ? opener : trigger)?.focus({ preventScroll: true });
  }, [isOpen, triggerRef]);

  function handleKeyDown(event: ReactKeyboardEvent<HTMLDialogElement>) {
    if (event.key !== 'Tab') return;

    const dialog = dialogRef.current;
    if (!dialog) return;

    const focusableElements = getFocusableElements(dialog);
    if (focusableElements.length === 0) {
      event.preventDefault();
      closeButtonRef.current?.focus();
      return;
    }

    const firstElement = focusableElements[0];
    const lastElement = focusableElements[focusableElements.length - 1];
    const activeElement = document.activeElement;
    const isFocusInsideDialog =
      activeElement instanceof HTMLElement && dialog.contains(activeElement);

    if (event.shiftKey) {
      if (!isFocusInsideDialog || activeElement === firstElement) {
        event.preventDefault();
        lastElement.focus();
      }
      return;
    }

    if (!isFocusInsideDialog || activeElement === lastElement) {
      event.preventDefault();
      firstElement.focus();
    }
  }

  function handleClick(event: ReactMouseEvent<HTMLDialogElement>) {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (event.target !== dialog) {
      return;
    }

    const rect = dialog.getBoundingClientRect();
    const isBackdropClick =
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom;

    if (isBackdropClick) {
      onCloseRef.current();
    }
  }

  return {
    dialogRef,
    closeButtonRef,
    dialogProps: { onKeyDown: handleKeyDown, onClick: handleClick },
  };
}
