import { defineConfig } from 'astro/config';
import { styleguide } from './src/styleguide/integration';

export default defineConfig({
  // The public address. Canonical links, the sitemap and sharing previews are built from it.
  site: 'https://swayambhosale.vercel.app',
  // One address for each page. vercel.json redirects the other form to it.
  trailingSlash: 'never',
  output: 'static',
  integrations: [styleguide()],
});
