import { expect, test, type Page } from '@playwright/test';
import { expectNoSidewaysScroll, expectNoViolations } from './accessibility';
import { nextControl } from './keyboard';

// An accessibility check in the middle of an entrance would measure text that is half faded in.
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const field = (page: Page, name: string | RegExp) => page.getByRole('textbox', { name });
const sendButton = (page: Page) => page.getByRole('button', { name: /Send/ });

async function fillIn(page: Page): Promise<void> {
  await field(page, 'Name').fill('Ada');
  await field(page, 'Email').fill('ada@example.com');
  await field(page, 'Message').fill('Hello.\nCan we talk?');
}

/** Answers in place of the endpoint, and keeps what the page sent. */
async function answerWith(page: Page, status: number, body: object): Promise<unknown[]> {
  const received: unknown[] = [];
  await page.route('/api/contact', async (route) => {
    received.push(route.request().postDataJSON());
    await route.fulfill({ status, json: body });
  });
  return received;
}

test('sends a message with the keyboard and confirms it', async ({ page }) => {
  const received = await answerWith(page, 200, { sent: true });
  await page.goto('/');

  await field(page, 'Name').focus();
  await page.keyboard.type('Ada');
  await page.keyboard.press(nextControl(page));
  await page.keyboard.type('ada@example.com');
  await page.keyboard.press(nextControl(page));
  await page.keyboard.press(nextControl(page));
  await page.keyboard.type('Hello.');
  // The hidden field is not in the way.
  await page.keyboard.press(nextControl(page));
  await expect(sendButton(page)).toBeFocused();
  await page.keyboard.press('Enter');

  const confirmation = page.getByText("Delivered. Thank you, I'll get back to you.");
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toBeFocused();
  await expect(sendButton(page)).toBeHidden();
  expect(received).toEqual([
    { name: 'Ada', email: 'ada@example.com', company: '', message: 'Hello.', subject: '' },
  ]);
  await expectNoViolations(page);
});

test('explains each mistake next to its field and sends nothing', async ({ page }) => {
  const received = await answerWith(page, 200, { sent: true });
  await page.goto('/');
  await field(page, 'Email').fill('ada');
  await field(page, 'Message').fill('a'.repeat(2001));

  await sendButton(page).click();

  await expect(field(page, 'Name')).toBeFocused();
  await expect(field(page, 'Name')).toHaveAccessibleDescription('Enter your name.');
  await expect(field(page, 'Email')).toHaveAccessibleDescription(/name@example\.com/);
  await expect(field(page, 'Message')).toHaveAccessibleDescription(/This has 2,001\./);
  await expect(field(page, 'Company')).not.toHaveAttribute('aria-invalid');
  await expectNoViolations(page);
  await expectNoSidewaysScroll(page);

  await field(page, 'Name').fill('Ada');
  await expect(field(page, 'Name')).not.toHaveAttribute('aria-invalid');
  expect(received).toEqual([]);
});

test('marks a field that only the endpoint refuses', async ({ page }) => {
  await answerWith(page, 400, { error: 'invalid', fields: ['email'] });
  await page.goto('/');
  await fillIn(page);

  await sendButton(page).click();

  await expect(field(page, 'Email')).toBeFocused();
  await expect(field(page, 'Email')).toHaveAttribute('aria-invalid', 'true');
});

test('keeps the text and shows the email address when sending fails', async ({ page }) => {
  await page.goto('/');
  await fillIn(page);

  // The real endpoint, which has no credentials here.
  await sendButton(page).click();

  const failure = page.getByRole('alert');
  await expect(failure).toContainText('Your message was not sent');
  await expect(failure.getByRole('link')).toHaveAttribute('href', /^mailto:.+@/);
  await expect(field(page, 'Message')).toHaveValue('Hello.\nCan we talk?');
  await expectNoViolations(page);
  await expectNoSidewaysScroll(page);

  await answerWith(page, 200, { sent: true });
  await sendButton(page).click();
  await expect(page.getByText('Delivered.')).toBeVisible();
});

test('keeps the text when the firewall refuses the message', async ({ page }) => {
  const body = '<!doctype html><title>Too many requests</title>';
  await page.route('/api/contact', (route) => route.fulfill({ status: 429, body }));
  await page.goto('/');
  await fillIn(page);

  await sendButton(page).click();

  await expect(page.getByRole('alert').getByRole('link')).toBeVisible();
  await expect(field(page, 'Message')).toHaveValue('Hello.\nCan we talk?');
});

test('says that it is offline instead of losing the text', async ({ page, context }) => {
  await page.goto('/');
  await fillIn(page);
  await context.setOffline(true);

  await sendButton(page).click();

  await expect(page.getByRole('alert')).toContainText('Your message was not sent');
  await expect(field(page, 'Name')).toHaveValue('Ada');
});

test('sends once when the button is pressed twice', async ({ page }) => {
  let calls = 0;
  let release = (): void => undefined;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route('/api/contact', async (route) => {
    calls += 1;
    await held;
    await route.fulfill({ json: { sent: true } });
  });
  await page.goto('/');
  await fillIn(page);

  await sendButton(page).click();
  await expect(page.getByRole('button', { name: 'Sending…' })).toHaveAttribute(
    'aria-disabled',
    'true',
  );
  await page.keyboard.press('Enter');
  release();

  await expect(page.getByText('Delivered.')).toBeVisible();
  expect(calls).toBe(1);
});

test.describe('with motion', () => {
  test.use({ contextOptions: { reducedMotion: 'no-preference' } });

  test('delivers the packet to the postbox after a message was sent', async ({ page }) => {
    // Counts the starts. The movement is short, so a look at the page could come too late.
    await page.addInitScript(() => {
      const animate = Element.prototype.animate;
      Element.prototype.animate = function (...settings) {
        if (this.matches('.postbox-packet')) {
          const { dataset } = document.documentElement;
          dataset['deliveries'] = String(Number(dataset['deliveries'] ?? 0) + 1);
        }
        return animate.apply(this, settings);
      };
    });
    const deliveries = () =>
      page.evaluate(() => Number(document.documentElement.dataset['deliveries'] ?? 0));
    await answerWith(page, 200, { sent: true });
    await page.goto('/');
    await fillIn(page);
    const before = await deliveries();

    await sendButton(page).click();
    await page.locator('.postbox').scrollIntoViewIfNeeded();

    await expect.poll(deliveries).toBeGreaterThan(before);
  });
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('shows the email address instead of a form that cannot work', async ({ page }) => {
    await page.goto('/');

    await expect(sendButton(page)).toHaveCount(0);
    await expect(page.locator('#contact a[href^="mailto:"]').last()).toBeVisible();
  });
});
