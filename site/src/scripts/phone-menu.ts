/** Must match the width in Header.astro and PhoneMenu.astro where the links return. */
const wideScreen = '(min-width: 1001px)';

/**
 * Opens and closes the phone menu. It is a modal <dialog>, so the browser itself keeps focus
 * inside, closes it on Escape and returns focus to the button that opened it.
 */
export function setUpPhoneMenu(opener: HTMLButtonElement, menu: HTMLDialogElement): void {
  const page = document.documentElement;

  opener.addEventListener('click', () => {
    menu.showModal();
    opener.setAttribute('aria-expanded', 'true');
    page.classList.add('menu-open');
  });

  // Runs for every way of closing: the button, a link, Escape or a wider window.
  menu.addEventListener('close', () => {
    opener.setAttribute('aria-expanded', 'false');
    page.classList.remove('menu-open');
  });

  menu.addEventListener('click', (event) => {
    if (event.target instanceof Element && event.target.closest('a, [data-close]')) menu.close();
  });

  window.matchMedia(wideScreen).addEventListener('change', ({ matches }) => {
    if (matches && menu.open) menu.close();
  });
}
