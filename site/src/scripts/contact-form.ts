import { contactLimits, type ContactField } from '../lib/contact';
import { post } from './post';

/** Longer than the endpoint itself waits for Salesforce. */
const timeout = 25_000;

type Control = HTMLInputElement | HTMLTextAreaElement;

const emailProblem = 'Enter an email address like name@example.com.';
const missing: Partial<Record<ContactField, string>> = {
  name: 'Enter your name.',
  email: 'Enter your email address.',
  message: 'Write a message.',
};

const isField = (name: unknown): name is ContactField =>
  typeof name === 'string' && Object.hasOwn(contactLimits, name);

/** What is wrong with a field, or nothing. */
function findProblem({ name, value, required, validity }: Control): string | undefined {
  if (!isField(name)) return undefined;
  const length = value.trim().length;
  if (required && length === 0) return missing[name];
  if (validity.typeMismatch) return emailProblem;
  if (length > contactLimits[name]) {
    const count = (number: number) => number.toLocaleString('en-US');
    return `Use ${count(contactLimits[name])} characters or fewer. This has ${count(length)}.`;
  }
  return undefined;
}

function showProblem(control: Control, problem: string | undefined): void {
  const text = document.getElementById(`${control.id}-problem`);
  if (text) {
    text.textContent = problem ?? '';
    text.hidden = !problem;
  }
  if (problem) control.setAttribute('aria-invalid', 'true');
  else control.removeAttribute('aria-invalid');
}

/**
 * Sends the form without leaving the page. The text is cleared only after the message was sent,
 * so a failure never loses what somebody wrote.
 */
export function setUpContactForm(root: HTMLElement, onSent: () => void): void {
  const form = root.querySelector('form');
  const button = root.querySelector<HTMLButtonElement>('button[type="submit"]');
  const progress = root.querySelector<HTMLElement>('[data-progress]');
  const failure = root.querySelector<HTMLElement>('[data-failure]');
  const sent = root.querySelector<HTMLElement>('[data-sent]');
  if (!form || !button || !progress || !failure || !sent) return;

  const controls = [...form.querySelectorAll<Control>('input, textarea')];
  // The messages below say more than the ones of the browser, and stay on the page.
  form.noValidate = true;
  let sending = false;

  const showProblems = (problems: Map<Control, string>) => {
    for (const control of controls) showProblem(control, problems.get(control));
    problems.keys().next().value?.focus();
  };

  // A corrected field loses its message at once. A new message waits until the form is sent.
  form.addEventListener('input', ({ target }) => {
    const control = controls.find((control) => control === target);
    if (control?.hasAttribute('aria-invalid') && !findProblem(control)) {
      showProblem(control, undefined);
    }
  });

  const send = async () => {
    failure.hidden = true;
    const problems = new Map<Control, string>();
    for (const control of controls) {
      const problem = findProblem(control);
      if (problem) problems.set(control, problem);
    }
    showProblems(problems);
    if (problems.size > 0) return;

    sending = true;
    // Not disabled, because a disabled button loses the focus.
    button.setAttribute('aria-disabled', 'true');
    progress.textContent = 'Sending your message.';
    const reply = await post(form.action, Object.fromEntries(new FormData(form)), timeout);
    sending = false;
    button.removeAttribute('aria-disabled');
    progress.textContent = '';

    if (reply?.status === 200) {
      form.reset();
      form.hidden = true;
      sent.hidden = false;
      sent.focus();
      onSent();
      return;
    }
    const names = Array.isArray(reply?.body['fields']) ? reply.body['fields'] : [];
    const refused = controls.filter(({ name }) => isField(name) && names.includes(name));
    if (refused.length > 0) {
      showProblems(
        new Map(
          refused.map((control) => [
            control,
            control.name === 'email' ? emailProblem : 'Check this field.',
          ]),
        ),
      );
    } else {
      failure.hidden = false;
    }
  };

  form.addEventListener('submit', (event) => {
    event.preventDefault();
    if (!sending) void send();
  });
}
