import { defineConfig, devices } from '@playwright/test';

const port = 4329;
const styleguidePort = 4330;
export const styleguideUrl = `http://localhost:${styleguidePort}/styleguide`;

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env['CI']),
  reporter: process.env['CI'] ? [['github'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: `http://localhost:${port}`,
    trace: 'retain-on-failure',
  },
  projects: [
    {
      name: 'desktop',
      use: { ...devices['Desktop Chrome'], viewport: { width: 1440, height: 900 } },
    },
    // 360 px is the narrowest width the site supports.
    { name: 'phone', use: { ...devices['Pixel 7'], viewport: { width: 360, height: 740 } } },
  ],
  // Both build first, so the tests never run against an old build. --ignore-lock keeps each
  // server in the foreground and separate from any preview that is already running.
  webServer: [
    {
      command: `npm run build && npm run preview -- --port ${port} --ignore-lock`,
      port,
      reuseExistingServer: false,
    },
    {
      // The same site with the internal styleguide, which a production build leaves out.
      command: `npm run build -- --outDir dist-styleguide && npm run preview -- --outDir dist-styleguide --port ${styleguidePort} --ignore-lock`,
      env: { STYLEGUIDE: 'true' },
      port: styleguidePort,
      reuseExistingServer: false,
    },
  ],
});
