/**
 * Joins the card that was opened to the top of its page, just before the browser leaves. The
 * other cards take no part. A browser without page transitions never sends this event.
 */
export function setUpCardTransition(cards: Iterable<HTMLElement>): void {
  window.addEventListener('pageswap', ({ activation }) => {
    const address = activation?.entry?.url;
    for (const card of cards) {
      const opened = card.querySelector('a')?.href === address;
      card.style.setProperty('view-transition-name', opened ? 'project-colour' : 'none');
    }
  });
}
