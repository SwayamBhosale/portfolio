import { runTask } from './frame-loop';
import { onFirstEntry } from './on-screen';

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

/** Checked before every movement, because the setting can change while the page is open. */
export const canMove = (): boolean => !reducedMotion.matches;

export const onMotionSettingChange = (action: () => void): void => {
  reducedMotion.addEventListener('change', action);
};

const styles = getComputedStyle(document.documentElement);
const token = (name: string): string => styles.getPropertyValue(name).trim();

export const easing = {
  arrive: token('--ease-arrive'),
  travel: token('--ease-travel'),
  spring: token('--ease-spring'),
};

const entrances = {
  rise: {
    frames: [{ opacity: 0, transform: 'translateY(32px)' }, {}],
    duration: 700,
    easing: easing.arrive,
  },
  plank: {
    frames: [{ opacity: 0, transform: 'rotate(-24deg) scaleX(0.5)' }, {}],
    duration: 700,
    easing: easing.spring,
  },
  swing: {
    frames: [11, -7, 4, -2, 0].map((angle) => ({ transform: `rotate(${angle}deg)` })),
    duration: 2200,
    easing: 'ease-in-out',
  },
} satisfies Record<string, { frames: Keyframe[]; duration: number; easing: string }>;

type Entrance = keyof typeof entrances | 'words' | 'count';

/**
 * Splits a heading into words that rise one after another, then puts the plain text back. The
 * heading keeps its text the whole time, so nothing changes for a screen reader.
 */
function raiseWords(heading: HTMLElement): void {
  const text = heading.textContent.trim();
  const words = text.split(/\s+/).map((word) => {
    const mask = document.createElement('span');
    mask.className = 'word-mask';
    const inner = document.createElement('span');
    inner.textContent = word;
    mask.append(inner);
    return { mask, inner };
  });
  heading.replaceChildren(...words.flatMap(({ mask }, index) => (index ? [' ', mask] : [mask])));

  const risen = words.map(
    ({ inner }, index) =>
      inner.animate([{ transform: 'translateY(1.3em)' }, { transform: 'none' }], {
        duration: 850,
        delay: 60 + index * 60,
        easing: easing.arrive,
        fill: 'backwards',
      }).finished,
  );
  void Promise.allSettled(risen).then(() => {
    heading.textContent = text;
  });
}

/** Counts up to the number in the element. It ends on exactly the text it started with. */
function countUp(element: HTMLElement): void {
  const text = element.textContent;
  const total = Number(text.replace(/\D/g, ''));
  let start: number | undefined;

  runTask((now) => {
    start ??= now;
    const progress = Math.min(1, (now - start) / 1400);
    if (progress === 1 || !canMove()) {
      element.textContent = text;
      return false;
    }
    element.textContent = Math.round(total * (1 - (1 - progress) ** 4)).toLocaleString('en-US');
    return true;
  });
}

/** The place among siblings that enter in the same way, so that they follow one another. */
function order(element: HTMLElement): number {
  const siblings = [...(element.parentElement?.children ?? [])].filter(
    (sibling) =>
      sibling instanceof HTMLElement && sibling.dataset['enter'] === element.dataset['enter'],
  );
  return siblings.indexOf(element);
}

/** Plays the entrance named in data-enter. The element is already visible without it. */
function enter(element: HTMLElement): void {
  if (!canMove()) return;
  const name = element.dataset['enter'] as Entrance;
  if (name === 'words') raiseWords(element);
  else if (name === 'count') countUp(element);
  else {
    const { frames, duration, easing } = entrances[name];
    element.animate(frames, {
      duration,
      easing,
      delay: 80 + order(element) * 90,
      fill: 'backwards',
    });
  }
}

/** Everything with data-enter plays its entrance once, when it first comes on screen. */
export function setUpEntrances(root: ParentNode): void {
  for (const element of root.querySelectorAll<HTMLElement>('[data-enter]')) {
    onFirstEntry(element, () => {
      enter(element);
    });
  }
}
