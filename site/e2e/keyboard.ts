import type { Page } from '@playwright/test';

/**
 * The key that moves to the next control. Safari on a Mac passes over links and buttons with Tab
 * alone, unless the visitor changes a setting, and reaches them with Option and Tab.
 */
export const nextControl = (page: Page): string =>
  page.context().browser()?.browserType().name() === 'webkit' && process.platform === 'darwin'
    ? 'Alt+Tab'
    : 'Tab';
