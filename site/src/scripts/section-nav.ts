import { runOnScroll } from './frame-loop';

/** The part of the screen height above which a section counts as being read. */
const readingLine = 0.4;

interface Place {
  /** The number of the section being read. */
  index: number;
  /** How far the reader is from its start to the start of the next one, from 0 to 1. */
  part: number;
}

function findPlace(sections: readonly HTMLElement[]): Place {
  const line = window.innerHeight * readingLine;
  const tops = sections.map((section) => section.getBoundingClientRect().top);
  const index = Math.max(
    0,
    tops.findLastIndex((top) => top < line),
  );
  const start = tops[index] ?? 0;
  const end = tops[index + 1];
  // The last section has no next one, and the wire ends at its start.
  const part = end === undefined ? 0 : Math.min(1, Math.max(0, (line - start) / (end - start)));
  return { index, part };
}

/** Marks the link of the section being read and moves the packet along the wire. */
export function setUpSectionNav(nav: HTMLElement): void {
  const links = [...nav.querySelectorAll<HTMLAnchorElement>('a')];
  const sections = links.flatMap(({ hash }) => document.getElementById(hash.slice(1)) ?? []);
  const fill = nav.querySelector<HTMLElement>('.fill');
  const packet = nav.querySelector<SVGElement>('.place');
  if (!fill || !packet || links.length < 2 || sections.length !== links.length) return;

  runOnScroll(() => {
    // Smaller screens do not show it, so there is nothing to do.
    if (nav.offsetParent === null) return false;

    const { index, part } = findPlace(sections);
    const started = window.scrollY > 40;
    const steps = links.length - 1;
    const distance = started ? index + part : 0;
    const step = links[0]?.offsetHeight ?? 0;

    links.forEach((link, place) => {
      if (started && place === index) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      link.classList.toggle('passed', started && place <= index);
    });
    fill.style.transform = `scaleY(${(distance / steps).toFixed(4)})`;
    packet.style.opacity = started ? '1' : '0';
    packet.style.transform = `translateY(${(distance * step).toFixed(1)}px)`;
    return false;
  });
}

/** The line under the header that shows how much of the page has been read. */
export function setUpProgress(line: HTMLElement): void {
  runOnScroll(() => {
    if (line.offsetParent === null) return false;
    const distance = document.documentElement.scrollHeight - window.innerHeight;
    const progress = distance > 0 ? Math.min(1, Math.max(0, window.scrollY / distance)) : 0;
    line.style.transform = `scaleX(${progress.toFixed(4)})`;
    return false;
  });
}
