import { expect, it } from 'vitest';
import { formatCount, formatDate, formatPeriod, formatWord } from './format';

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

it.each([
  [{ startDate: '2025', isCurrent: true }, '2025 to present'],
  [{ startDate: '2023-06', endDate: '2024-01', isCurrent: false }, 'June 2023 to January 2024'],
  [{ startDate: '2025', isCurrent: false }, '2025'],
  [{ endDate: '2024', isCurrent: false }, '2024'],
  [{ isCurrent: true }, undefined],
])('writes the period %o as %s', (period, text) => {
  expect(formatPeriod(period)).toBe(text);
});

it('writes small numbers as words', () => {
  expect(formatWord(3)).toBe('Three');
  expect(formatWord(12)).toBe('12');
});
