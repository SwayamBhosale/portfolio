import { questionLimit } from '../lib/assistant';
import { post } from './post';

/** Longer than the endpoint itself waits for Salesforce. */
const timeout = 58_000;

/** One conversation. It goes on when the panel is closed, and ends when the visitor leaves. */
class Conversation {
  #session: string | undefined;

  async ask(text: string): Promise<string | undefined> {
    // A second try, because the session may have ended since the last question.
    for (let attempt = 0; attempt < 2; attempt += 1) {
      this.#session ??= await this.#start();
      if (!this.#session) return undefined;
      const answer = await post(
        '/api/assistant/message',
        { session: this.#session, text },
        timeout,
      );
      const reply = answer?.body['reply'];
      if (answer?.status === 200 && typeof reply === 'string') return reply;
      // The next question starts again, because the agent may still be busy with this one.
      this.#session = undefined;
      if (answer?.status !== 410) return undefined;
    }
    return undefined;
  }

  end(): void {
    if (!this.#session) return;
    // keepalive lets the request finish after the page is gone.
    void fetch('/api/assistant/end', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ session: this.#session }),
      keepalive: true,
    }).catch(() => undefined);
    this.#session = undefined;
  }

  async #start(): Promise<string | undefined> {
    const answer = await post('/api/assistant/start', {}, timeout);
    const session = answer?.body['session'];
    return answer?.status === 200 && typeof session === 'string' ? session : undefined;
  }
}

export function setUpConversation(panel: HTMLDialogElement): void {
  const form = panel.querySelector('form');
  const input = panel.querySelector('textarea');
  const button = panel.querySelector<HTMLButtonElement>('button[type="submit"]');
  const log = panel.querySelector<HTMLElement>('.log');
  const suggestions = panel.querySelector<HTMLElement>('.suggestions');
  const waiting = panel.querySelector<HTMLElement>('.waiting');
  const progress = panel.querySelector<HTMLElement>('[data-progress]');
  const failure = panel.querySelector<HTMLElement>('.failure');
  const problem = panel.querySelector<HTMLElement>('.problem');
  if (!form || !input || !button || !log || !suggestions) return;
  if (!waiting || !progress || !failure || !problem) return;

  const conversation = new Conversation();
  let busy = false;
  form.noValidate = true;
  failure.hidden = true;

  /** Only ever as text, so an answer cannot bring a link, a picture or a script with it. */
  const addEntry = (speaker: 'You' | 'Messenger', text: string): HTMLElement => {
    const entry = document.createElement('p');
    entry.className = speaker === 'You' ? 'entry mine' : 'entry';
    const label = document.createElement('span');
    label.className = 'visually-hidden';
    label.textContent = `${speaker}: `;
    entry.append(label, text);
    log.append(entry);
    // The start of a long answer matters more than its end.
    log.scrollTop = entry.offsetTop - log.offsetTop - 12;
    return entry;
  };

  const showProblem = (text: string): void => {
    problem.textContent = text;
    problem.hidden = !text;
    if (text) input.setAttribute('aria-invalid', 'true');
    else input.removeAttribute('aria-invalid');
  };

  const setBusy = (value: boolean): void => {
    busy = value;
    waiting.hidden = !value;
    progress.textContent = value ? 'Carrying your question.' : '';
    // Not disabled, because a disabled button loses the focus.
    if (value) button.setAttribute('aria-disabled', 'true');
    else button.removeAttribute('aria-disabled');
  };

  const ask = async (text: string): Promise<void> => {
    if (busy) return;
    if (!text || text.length > questionLimit) {
      showProblem(
        text
          ? `Use ${questionLimit} characters or fewer. This has ${text.length.toLocaleString('en-US')}.`
          : 'Write a question.',
      );
      input.focus();
      return;
    }
    showProblem('');
    failure.hidden = true;
    suggestions.hidden = true;
    input.value = '';
    const question = addEntry('You', text);
    setBusy(true);
    const reply = await conversation.ask(text);
    setBusy(false);
    if (reply) {
      addEntry('Messenger', reply);
      return;
    }
    // Back into the field, unless the visitor has already started on something else.
    question.remove();
    input.value ||= text;
    failure.hidden = false;
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    void ask(input.value.trim());
  });
  input.addEventListener('keydown', (event) => {
    // Enter also confirms a word in some keyboards, for example in Hindi or Japanese.
    if (event.key !== 'Enter' || event.shiftKey || event.isComposing) return;
    event.preventDefault();
    form.requestSubmit();
  });
  input.addEventListener('input', () => {
    if (!problem.hidden && input.value.trim().length <= questionLimit) showProblem('');
  });
  suggestions.addEventListener('click', ({ target }) => {
    const suggestion = target instanceof Element ? target.closest('[data-question]') : null;
    if (!suggestion?.textContent) return;
    // The button is about to disappear, so the focus needs another place.
    log.focus();
    void ask(suggestion.textContent.trim());
  });
  window.addEventListener('pagehide', () => {
    conversation.end();
  });
}
