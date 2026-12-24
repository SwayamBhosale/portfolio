import type { AstroIntegration } from 'astro';

/**
 * Adds the internal /styleguide page. It lives outside src/pages, so a normal production build
 * does not know it exists. The browser tests ask for it with STYLEGUIDE=true.
 */
export function styleguide(): AstroIntegration {
  return {
    name: 'styleguide',
    hooks: {
      'astro:config:setup': ({ command, injectRoute }) => {
        if (command !== 'dev' && process.env['STYLEGUIDE'] !== 'true') return;
        injectRoute({
          pattern: '/styleguide',
          entrypoint: new URL('./styleguide.astro', import.meta.url),
        });
      },
    },
  };
}
