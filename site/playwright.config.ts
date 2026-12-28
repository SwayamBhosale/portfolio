import { defineConfig, devices } from '@playwright/test';

const port = 4329;
const styleguidePort = 4330;
export const styleguideUrl = `http://localhost:${styleguidePort}/styleguide`;
/** A sample project with every section, which real projects do not have yet. */
export const sampleProjectUrl = `${styleguideUrl}/project`;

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
  // Both build first, so the tests never run against an old build.
  webServer: [
    {
      command: `npm run build && node e2e/server.ts dist ${port}`,
      // The tests check the site and not the content, so they never depend on Salesforce.
      env: { CONTENT_SOURCE: 'local' },
      port,
      reuseExistingServer: false,
    },
    {
      // The same site with the internal styleguide, which a production build leaves out.
      command: `npm run build -- --outDir dist-styleguide && node e2e/server.ts dist-styleguide ${styleguidePort}`,
      env: { CONTENT_SOURCE: 'local', STYLEGUIDE: 'true' },
      port: styleguidePort,
      reuseExistingServer: false,
    },
  ],
});
