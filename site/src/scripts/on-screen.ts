type Listener = (visible: boolean) => void;

const listeners = new Map<Element, Listener>();
let observer: IntersectionObserver | undefined;

/** The only observer on the page. It tells each element when it enters and leaves the screen. */
function getObserver(): IntersectionObserver {
  observer ??= new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) listeners.get(target)?.(isIntersecting);
  });
  return observer;
}

export function watch(element: Element, listener: Listener): void {
  listeners.set(element, listener);
  getObserver().observe(element);
}

/** Runs the action the first time the element is on screen, and then stops watching it. */
export function onFirstEntry(element: Element, action: () => void): void {
  watch(element, (visible) => {
    if (!visible) return;
    listeners.delete(element);
    getObserver().unobserve(element);
    action();
  });
}
