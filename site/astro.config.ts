import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import vercel from '@astrojs/vercel';
import { defineConfig } from 'astro/config';
import { styleguide } from './src/styleguide/integration';

// The content source reads process.env. On Vercel the settings are already there.
const envFile = fileURLToPath(new URL('.env', import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);

export default defineConfig({
  // The public address. Canonical links, the sitemap and sharing previews are built from it.
  site: 'https://swayambhosale.vercel.app',
  // One address for each page. vercel.json redirects the other form to it.
  trailingSlash: 'never',
  // Every page is a file. Only the endpoints in src/pages/api run on a server.
  output: 'static',
  // An answer of the assistant can take a while. The endpoints stop earlier by themselves.
  adapter: vercel({ maxDuration: 60 }),
  integrations: [styleguide()],
  // The content security policy in vercel.json allows only files, so nothing may be put inline.
  build: { inlineStylesheets: 'never' },
  vite: { build: { assetsInlineLimit: 0 } },
});
