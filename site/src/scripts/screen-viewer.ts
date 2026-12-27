import { canMove } from './motion';

/** The time without scrolling, in milliseconds, after which a swipe counts as finished. */
const settled = 120;

/**
 * Opens the screenshots in a modal <dialog>. The browser keeps focus inside, closes it on Escape
 * and returns focus to the picture that opened it.
 */
export function setUpScreenViewer(
  viewer: HTMLDialogElement,
  openers: readonly HTMLAnchorElement[],
): void {
  const strip = viewer.querySelector<HTMLElement>('.strip');
  const count = viewer.querySelector<HTMLElement>('.count');
  const steps = [...viewer.querySelectorAll<HTMLButtonElement>('[data-step]')];
  if (!strip || !count) return;

  const last = openers.length - 1;
  let current = 0;

  const show = (index: number) => {
    current = Math.min(last, Math.max(0, index));
    const text = `Screenshot ${current + 1} of ${last + 1}`;
    // Setting the same text again could make a screen reader repeat it.
    if (count.textContent !== text) count.textContent = text;
    for (const button of steps) {
      const target = current + Number(button.dataset['step']);
      const atEnd = target < 0 || target > last;
      // A disabled button loses focus, and the arrow keys would stop working.
      if (atEnd && button === document.activeElement) strip.focus();
      button.disabled = atEnd;
    }
  };

  const scrollTo = (index: number, behavior: ScrollBehavior) => {
    show(index);
    strip.scrollTo({ left: current * strip.clientWidth, behavior });
  };
  const step = (by: number) => {
    scrollTo(current + by, canMove() ? 'smooth' : 'instant');
  };

  openers.forEach((opener, index) => {
    opener.addEventListener('click', (event) => {
      // With one of these keys the visitor asks for a new tab or a download.
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      viewer.showModal();
      scrollTo(index, 'instant');
    });
  });

  for (const button of steps) {
    button.addEventListener('click', () => {
      step(Number(button.dataset['step']));
    });
  }

  viewer.addEventListener('keydown', (event) => {
    const by = { ArrowLeft: -1, ArrowRight: 1 }[event.key];
    if (!by) return;
    event.preventDefault();
    step(by);
  });

  viewer.addEventListener('click', ({ target }) => {
    if (target instanceof Element && target.closest('[data-close]')) viewer.close();
  });

  let timer: ReturnType<typeof setTimeout> | undefined;
  strip.addEventListener(
    'scroll',
    () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        if (viewer.open) show(Math.round(strip.scrollLeft / strip.clientWidth));
      }, settled);
    },
    { passive: true },
  );
}
