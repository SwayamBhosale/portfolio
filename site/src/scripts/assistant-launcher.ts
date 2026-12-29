/**
 * Opens the panel of the assistant. It is a modal <dialog>, so the browser keeps focus inside,
 * closes it on Escape and returns focus to the button. The conversation is loaded on first use.
 */
export function setUpLauncher(launcher: HTMLButtonElement, panel: HTMLDialogElement): void {
  let loading: Promise<void> | undefined;

  const load = async (): Promise<void> => {
    const { setUpConversation } = await import('./assistant');
    setUpConversation(panel);
  };

  const prepare = (): void => {
    loading ??= load().catch(() => {
      loading = undefined;
      panel.querySelector('.failure')?.removeAttribute('hidden');
    });
  };

  launcher.addEventListener('click', () => {
    panel.showModal();
    // On a touch screen the keyboard would cover the suggested questions.
    if (window.matchMedia('(pointer: fine)').matches) panel.querySelector('textarea')?.focus();
    prepare();
  });

  panel.addEventListener('submit', (event) => {
    // Without the conversation the browser would leave the page and show the bare answer.
    event.preventDefault();
    prepare();
  });

  panel.addEventListener('click', ({ target }) => {
    // The backdrop belongs to the dialog itself, and everything else is an element inside it.
    if (target === panel || (target instanceof Element && target.closest('[data-close]'))) {
      panel.close();
    }
  });
}
