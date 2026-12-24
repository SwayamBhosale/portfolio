/** Lets the plus button of a project card show its details. Only one card is open at a time. */
export function setUpQuickLook(buttons: readonly HTMLButtonElement[]): void {
  for (const button of buttons) {
    button.addEventListener('click', () => {
      const open = button.getAttribute('aria-expanded') !== 'true';
      for (const other of buttons) {
        other.setAttribute('aria-expanded', String(open && other === button));
      }
    });
  }
}
