/** Set after the first visit, so that the full opening plays only once. */
const storageKey = 'opening-seen';

/** The opening takes 3.6 s. A returning visitor gets it in 0.9 s, and scrolling ends it at once. */
const returningRate = 4;
const skipRate = 8;

/** Longer animations are not part of the opening: the packet's trips and the blinking eye. */
const longestOpeningStep = 5000;

function hasSeenOpening(): boolean {
  try {
    const seen = localStorage.getItem(storageKey) !== null;
    localStorage.setItem(storageKey, '1');
    return seen;
  } catch {
    // Storage can be blocked. Every visit then counts as the first one.
    return false;
  }
}

/** Plays what is left of the opening faster. What follows it starts at the matching moment. */
function hurry(hero: HTMLElement, rate: number): void {
  for (const animation of hero.getAnimations({ subtree: true })) {
    const { duration, delay = 0 } = animation.effect?.getComputedTiming() ?? {};
    if (typeof duration !== 'number') continue;
    if (duration < longestOpeningStep) {
      animation.updatePlaybackRate(rate);
    } else {
      const almostStarted = delay - 900;
      animation.currentTime = Math.max(Number(animation.currentTime ?? 0), almostStarted);
    }
  }
}

/** The opening itself is CSS. This only makes it shorter when nobody wants to wait for it. */
export function setUpOpening(hero: HTMLElement): void {
  const arrivedAtSection = location.hash.length > 1 || window.scrollY > 0;
  if (hasSeenOpening() || arrivedAtSection) hurry(hero, returningRate);

  const listening = new AbortController();
  const skip = () => {
    listening.abort();
    hurry(hero, skipRate);
  };
  for (const event of ['scroll', 'wheel', 'touchmove', 'keydown']) {
    window.addEventListener(event, skip, { passive: true, signal: listening.signal });
  }
}
