import { defineConfig } from 'astro/config';
import { styleguide } from './src/styleguide/integration';

export default defineConfig({
  output: 'static',
  integrations: [styleguide()],
});
