import { expect, test } from '@playwright/test';

/** These call the bundled function that Vercel runs. Unit tests cover the endpoints in detail. */
const message = { name: 'Ada', email: 'ada@example.com', message: 'Hello.' };

test('the contact endpoint refuses other sites', async ({ request }) => {
  const response = await request.post('/api/contact', {
    data: message,
    headers: { Origin: 'https://other.example' },
  });

  expect(response.status()).toBe(403);
});

test('the contact endpoint hides why Salesforce failed', async ({ request, baseURL }) => {
  const response = await request.post('/api/contact', {
    data: message,
    headers: { Origin: baseURL ?? '' },
  });

  expect(response.status()).toBe(502);
  expect(await response.json()).toEqual({ error: 'unavailable' });
  expect(response.headers()).toMatchObject({
    'cache-control': 'no-store',
    'x-content-type-options': 'nosniff',
  });
});

test('the assistant endpoints are on the server and fail quietly', async ({ request, baseURL }) => {
  const headers = { Origin: baseURL ?? '' };

  const start = await request.post('/api/assistant/start', { data: {}, headers });
  expect(start.status()).toBe(502);
  expect(await start.json()).toEqual({ error: 'unavailable' });

  const message = await request.post('/api/assistant/message', {
    data: { session: 'invented', text: 'a'.repeat(501) },
    headers,
  });
  expect(message.status()).toBe(400);
});

test('nobody can make the server resize pictures', async ({ page, request }) => {
  await page.goto('/');
  const picture = await page.locator('img').first().getAttribute('src');

  const response = await request.get('/_image', {
    params: { href: picture ?? '', w: '4000', f: 'png' },
  });

  expect(response.status()).toBe(404);
});
