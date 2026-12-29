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
