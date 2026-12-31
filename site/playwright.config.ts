import { defineConfig, devices } from '@playwright/test';

const port = 4329;
const styleguidePort = 4330;
/** This build has the contact form and the assistant turned off, so it also tests the site alone. */
export const siteAloneUrl = `http://localhost:${styleguidePort}`;
export const styleguideUrl = `${siteAloneUrl}/styleguide`;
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
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'], viewport: { width: 1440, height: 900 } },
    },
    // WebKit is the engine of Safari.
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'], viewport: { width: 1440, height: 900 } },
    },
    {
      name: 'webkit-phone',
      use: { ...devices['iPhone 14'], viewport: { width: 390, height: 844 } },
    },
  ],
  // Everything is built first, so the tests never run against an old build. One build follows the
  // other, because both write their endpoints to the same folder. The production build is last.
  webServer: {
    command: [
      'STYLEGUIDE=true CONTACT_ENABLED=false AGENT_ENABLED=false npm run build -- --outDir dist-styleguide',
      'npm run build',
      `node e2e/server.ts ${port} ${styleguidePort}`,
    ].join(' && '),
    // The tests check the site and not Salesforce, so they never depend on it. The endpoints have
    // no credentials here and must fail in a way that a visitor can live with.
    env: {
      CONTENT_SOURCE: 'local',
      CONTACT_ENABLED: 'true',
      SALESFORCE_DOMAIN: '',
      SALESFORCE_CLIENT_ID: '',
      SALESFORCE_CLIENT_SECRET: '',
      AGENT_ENABLED: 'true',
      AGENT_CLIENT_ID: '',
      AGENT_CLIENT_SECRET: '',
      AGENT_ID: '',
      AGENT_SESSION_SECRET: '',
    },
    port,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
