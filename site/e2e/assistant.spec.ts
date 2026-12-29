import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';

// An accessibility check in the middle of an entrance would measure text that is half faded in.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const opener = (page: Page) => page.getByRole('button', { name: 'Ask my messenger' });
const panel = (page: Page) => page.getByRole('dialog', { name: 'Ask my messenger' });
const question = (page: Page) => panel(page).getByRole('textbox', { name: 'Your question' });
const conversation = (page: Page) => panel(page).getByRole('log');

interface Answer {
  status?: number;
  body: object;
}

/** Answers in place of the endpoints, one entry for each question, and keeps what was sent. */
async function answerWith(page: Page, ...answers: Answer[]) {
  const sent: { path: string; body: Record<string, unknown> }[] = [];
  let sessions = 0;
  await page.route('/api/assistant/*', async (route) => {
    const path = new URL(route.request().url()).pathname.replace('/api/assistant/', '');
    sent.push({ path, body: route.request().postDataJSON() as Record<string, unknown> });
    if (path === 'start') {
      sessions += 1;
      await route.fulfill({ json: { session: `session-${sessions}` } });
    } else if (path === 'message') {
      const { status = 200, body } = answers.shift() ?? { status: 502, body: {} };
      await route.fulfill({ status, json: body });
    } else {
      await route.fulfill({ json: { ended: true } });
    }
  });
  return sent;
}

test('answers a typed question with the keyboard alone', async ({ page }) => {
  const sent = await answerWith(page, { body: { reply: 'An integration with Zendesk.' } });
  await page.goto('/');

  await opener(page).press('Enter');
  await expect(panel(page)).toContainText('AI assistant');
  await expect(panel(page)).toContainText('may be wrong');
  await expect(conversation(page)).toContainText("Hi, I carry Swayam's messages.");
  await expectNoViolations(page);
  await question(page).focus();
  await page.keyboard.type('What was built?');
  await page.keyboard.press('Enter');

  await expect(conversation(page)).toContainText('You: What was built?');
  await expect(conversation(page)).toContainText('Messenger: An integration with Zendesk.');
  await expect(question(page)).toHaveValue('');
  await expect(question(page)).toBeFocused();
  expect(sent).toEqual([
    { path: 'start', body: {} },
    { path: 'message', body: { session: 'session-1', text: 'What was built?' } },
  ]);
  await expectNoViolations(page);
  await expectNoSidewaysScroll(page);

  await page.keyboard.press('Escape');
  await expect(panel(page)).toBeHidden();
  await expect(opener(page)).toBeFocused();
});

test('asks a suggested question and keeps one session', async ({ page }) => {
  const sent = await answerWith(
    page,
    { body: { reply: 'One certification.' } },
    { body: { reply: 'Since December 2025.' } },
  );
  await page.goto('/projects/government-form-filling');
  await opener(page).click();

  await panel(page).getByRole('button', { name: 'Which certifications' }).click();
  await expect(conversation(page)).toContainText('One certification.');
  await expect(panel(page).getByRole('button', { name: 'Which certifications' })).toBeHidden();
  await question(page).fill('Since when?');
  await panel(page).getByRole('button', { name: 'Ask', exact: true }).click();

  await expect(conversation(page)).toContainText('Since December 2025.');
  expect(sent.map(({ path }) => path)).toEqual(['start', 'message', 'message']);
});

test('shows an answer as plain text', async ({ page }) => {
  const reply = '<img src=x onerror="document.title=1"> <a href="https://other.example">x</a>';
  await answerWith(page, { body: { reply } });
  await page.goto('/');
  await opener(page).click();
  await question(page).fill('Hello');
  await question(page).press('Enter');

  await expect(conversation(page)).toContainText(reply);
  await expect(conversation(page).locator('a, img')).toHaveCount(0);
});

test('starts again once when the session has ended', async ({ page }) => {
  const sent = await answerWith(
    page,
    { status: 410, body: { error: 'expired' } },
    { body: { reply: 'Here again.' } },
  );
  await page.goto('/');
  await opener(page).click();
  await question(page).fill('Still there?');
  await question(page).press('Enter');

  await expect(conversation(page)).toContainText('Here again.');
  expect(sent.map(({ path, body }) => [path, body['session']])).toEqual([
    ['start', undefined],
    ['message', 'session-1'],
    ['start', undefined],
    ['message', 'session-2'],
  ]);
});

test('keeps the question and shows the email address when it fails', async ({ page }) => {
  await page.goto('/');
  await opener(page).click();
  await question(page).fill('What was built?');

  // The real endpoint, which has no credentials here.
  await question(page).press('Enter');

  const failure = panel(page).getByRole('alert');
  await expect(failure).toContainText("I can't answer right now.");
  await expect(failure.getByRole('link')).toHaveAttribute('href', /^mailto:.+@/);
  await expect(question(page)).toHaveValue('What was built?');
  await expectNoViolations(page);

  await answerWith(page, { body: { reply: 'An integration.' } });
  await question(page).press('Enter');
  await expect(conversation(page)).toContainText('An integration.');
  await expect(failure).toBeHidden();
});

for (const [reason, status, body] of [
  ['the firewall refuses the request', 429, '<!doctype html><title>Too many requests</title>'],
  ['the assistant was just switched off', 503, '{"error":"unavailable"}'],
  ['the answer has another form', 200, '{"answer":"Hello"}'],
] as const) {
  test(`shows the email address when ${reason}`, async ({ page }) => {
    await page.route('/api/assistant/*', (route) => route.fulfill({ status, body }));
    await page.goto('/');
    await opener(page).click();
    await question(page).fill('What was built?');
    await question(page).press('Enter');

    await expect(panel(page).getByRole('alert').getByRole('link')).toBeVisible();
    await expect(question(page)).toHaveValue('What was built?');
  });
}

test('shows the email address when the visitor is offline', async ({ page, context }) => {
  await answerWith(page, { body: { reply: 'An integration.' } });
  await page.goto('/');
  await opener(page).click();
  await question(page).fill('What was built?');
  await question(page).press('Enter');
  await expect(conversation(page)).toContainText('An integration.');
  await page.unroute('/api/assistant/*');
  await context.setOffline(true);

  await question(page).fill('And then?');
  await question(page).press('Enter');

  await expect(panel(page).getByRole('alert')).toBeVisible();
  await expect(conversation(page)).toContainText('An integration.');
  await expect(question(page)).toHaveValue('And then?');
});

test('explains a question that is empty or too long, and sends nothing', async ({ page }) => {
  const sent = await answerWith(page);
  await page.goto('/');
  await opener(page).click();

  await question(page).press('Enter');
  await expect(question(page)).toHaveAccessibleDescription('Write a question.');
  await question(page).fill('a'.repeat(501));
  await question(page).press('Enter');
  await expect(question(page)).toHaveAccessibleDescription(
    /500 characters or fewer\. This has 501/,
  );
  await question(page).fill('a'.repeat(500));
  await expect(question(page)).not.toHaveAttribute('aria-invalid');
  expect(sent).toEqual([]);
});

test('loads its script and starts a session only when it is used', async ({ page }) => {
  const sent = await answerWith(page, { body: { reply: 'Yes.' } });
  const scripts: string[] = [];
  page.on('request', (request) => {
    if (request.resourceType() === 'script') scripts.push(request.url());
  });
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  const before = scripts.length;

  await opener(page).click();

  await expect.poll(() => scripts.length).toBeGreaterThan(before);
  expect(sent).toEqual([]);
});

for (const [way, ask] of [
  ['a suggestion', (page: Page) => panel(page).getByRole('button', { name: 'Which cert' }).click()],
  [
    'a typed question',
    async (page: Page) => {
      await question(page).fill('Which certifications does Swayam have?');
      await panel(page).getByRole('button', { name: 'Ask', exact: true }).click();
    },
  ],
] as const) {
  test(`answers ${way} that was sent before its script arrived`, async ({ page }) => {
    const sent = await answerWith(page, { body: { reply: 'One certification.' } });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    let release = (): void => undefined;
    const held = new Promise<void>((resolve) => {
      release = resolve;
    });
    await page.route('**/*.js', async (route) => {
      await held;
      await route.continue();
    });
    await opener(page).click();

    await ask(page);
    release();

    await expect(conversation(page)).toContainText('One certification.');
    expect(sent.map(({ path }) => path)).toEqual(['start', 'message']);
  });
}

test('shows the email address when its script cannot be loaded', async ({ page }) => {
  await page.goto('/');
  await page.waitForLoadState('networkidle');
  await page.route('**/*.js', (route) => route.abort());
  await opener(page).click();

  await expect(panel(page).getByRole('alert')).toContainText("I can't answer right now.");
  await question(page).fill('What was built?');
  await panel(page).getByRole('button', { name: 'Ask', exact: true }).click();

  await expect(page).toHaveURL('/');
  await expect(question(page)).toHaveValue('What was built?');
});

for (const path of ['/', '/projects/government-form-filling']) {
  test(`covers nothing at the end of ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));

    const button = await opener(page).boundingBox();
    const text = await page.getByRole('contentinfo').locator('.inner').boundingBox();
    expect(button?.y).toBeGreaterThanOrEqual((text?.y ?? 0) + (text?.height ?? 0));
  });
}

test('ends the session when the visitor leaves', async ({ page }) => {
  const sent = await answerWith(page, { body: { reply: 'Yes.' } });
  await page.goto('/');
  await opener(page).click();
  await question(page).fill('Hello');
  await question(page).press('Enter');
  await expect(conversation(page)).toContainText('Yes.');

  // The request of a page that is really closing cannot be seen from here, so only the event is
  // sent. With a real server, both following a link and closing the tab were checked by hand.
  await page.evaluate(() => window.dispatchEvent(new PageTransitionEvent('pagehide')));

  await expect.poll(() => sent.at(-1)).toEqual({ path: 'end', body: { session: 'session-1' } });
});

for (const [width, height] of [
  [1440, 900],
  [360, 640],
] as const) {
  test(`fits a long conversation at ${width} px`, async ({ page }) => {
    await answerWith(page, { body: { reply: 'A long answer. '.repeat(120) } });
    await page.setViewportSize({ width, height });
    await page.goto('/');
    await opener(page).click();
    await question(page).fill('Tell me everything');
    await question(page).press('Enter');

    await expect(conversation(page)).toContainText('A long answer.');
    await expect(question(page)).toBeInViewport({ ratio: 1 });
    await expect(panel(page).getByRole('button', { name: 'Close' })).toBeInViewport({ ratio: 1 });
    await expectNoSidewaysScroll(page);
    await expectNoViolations(page);
  });
}

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('has no button that cannot work', async ({ page }) => {
    await page.goto('/');

    await expect(opener(page)).toHaveCount(0);
  });
});
