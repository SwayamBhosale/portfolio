/**
 * Opens the panel of the assistant. It is a modal <dialog>, so the browser keeps focus inside,
 * closes it on Escape and returns focus to the button. The conversation is loaded on first use.
 */
export function setUpLauncher(launcher: HTMLButtonElement, panel: HTMLDialogElement): void {
  let ready = false;
  let loading: Promise<void> | undefined;

  const load = async (): Promise<void> => {
    const { setUpConversation } = await import('./assistant');
    setUpConversation(panel);
    ready = true;
  };

  const prepare = (): Promise<void> =>
    (loading ??= load().catch(() => {
      loading = undefined;
      panel.querySelector('.failure')?.removeAttribute('hidden');
    }));

  /** On a slow connection a visitor can ask before the conversation is there to hear it. */
  const repeatWhenReady = async (repeat: () => void): Promise<void> => {
    await prepare();
    if (ready) repeat();
  };

  launcher.addEventListener('click', () => {
    panel.showModal();
    // On a touch screen the keyboard would cover the suggested questions.
    if (window.matchMedia('(pointer: fine)').matches) panel.querySelector('textarea')?.focus();
    void prepare();
  });

  panel.addEventListener('submit', (event) => {
    // Without the conversation the browser would leave the page and show the bare answer.
    event.preventDefault();
    const { target } = event;
    if (ready || !(target instanceof HTMLFormElement)) return;
    void repeatWhenReady(() => {
      target.requestSubmit();
    });
  });

  panel.addEventListener('click', ({ target }) => {
    if (!(target instanceof Element)) return;
    // The backdrop belongs to the dialog itself, and everything else is an element inside it.
    if (target === panel || target.closest('[data-close]')) panel.close();
    const suggestion = target.closest<HTMLButtonElement>('[data-question]');
    if (ready || !suggestion) return;
    void repeatWhenReady(() => {
      suggestion.click();
    });
  });
}
