import { expect, it } from 'vitest';
import { formatCount, formatDate } from './format';

it.each([
  ['2025', '2025'],
  ['2025-12', 'December 2025'],
  ['2025-11-24', '24 November 2025'],
])('writes the date %s as %s', (date, text) => {
  expect(formatDate(date)).toBe(text);
});

it('separates thousands', () => {
  expect(formatCount(60400)).toBe('60,400');
});
