/** Writes a date with only the precision it has: 2025, 2025-12 or 2025-11-24. */
export function formatDate(date: string): string {
  const [, month, day] = date.split('-');
  return new Intl.DateTimeFormat('en-GB', {
    year: 'numeric',
    ...(month && { month: 'long' }),
    ...(day && { day: 'numeric' }),
    // The date has no time zone. Without this, a build machine in America shows the day before.
    timeZone: 'UTC',
  }).format(new Date(date));
}

export const formatCount = (count: number): string => count.toLocaleString('en-US');
