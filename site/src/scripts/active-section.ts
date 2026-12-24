import { currentSection } from '../lib/navigation';

/** Marks the header link of the section being read. Does nothing on pages without sections. */
export function trackActiveSection(header: HTMLElement): void {
  const entries = [...header.querySelectorAll<HTMLAnchorElement>('a[data-section]')].flatMap(
    (link) => {
      const id = link.dataset['section'];
      const section = id ? document.getElementById(id) : null;
      return id && section ? [{ id, link, section }] : [];
    },
  );
  if (entries.length === 0) return;

  let frame = 0;

  const update = () => {
    frame = 0;
    const page = document.documentElement;
    const current = currentSection(
      entries.map(({ id, section }) => ({ id, top: section.getBoundingClientRect().top })),
      window.innerHeight * 0.45,
      window.scrollY > 0 && window.scrollY + window.innerHeight >= page.scrollHeight - 2,
    );
    for (const { id, link } of entries) {
      if (id === current) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    }
  };

  // Scroll events can arrive many times per frame. One update per frame is enough.
  const queue = () => {
    frame ||= requestAnimationFrame(update);
  };

  document.addEventListener('scroll', queue, { passive: true });
  window.addEventListener('resize', queue);
  update();
}
