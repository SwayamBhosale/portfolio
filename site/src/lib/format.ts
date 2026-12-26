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

interface Period {
  startDate?: string | undefined;
  endDate?: string | undefined;
  isCurrent: boolean;
}

/** Writes "2025 to present". Shows only the dates that are known. */
export function formatPeriod({ startDate, endDate, isCurrent }: Period): string | undefined {
  if (!startDate) return endDate && formatDate(endDate);
  const end = isCurrent ? 'present' : endDate && formatDate(endDate);
  return end ? `${formatDate(startDate)} to ${end}` : formatDate(startDate);
}

const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];

/** Writes a small number as a word, to start a sentence with. */
export const formatWord = (count: number): string => words[count] ?? formatCount(count);
