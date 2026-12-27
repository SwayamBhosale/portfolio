import type { AstroIntegration } from 'astro';

/**
 * Adds the internal pages: /styleguide with every component, and /styleguide/project with a
 * sample project that has every section. They live outside src/pages, so a normal production build
 * does not know they exist. The browser tests ask for them with STYLEGUIDE=true.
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
        injectRoute({
          pattern: '/styleguide/project',
          entrypoint: new URL('./sample-project.astro', import.meta.url),
        });
      },
    },
  };
}
