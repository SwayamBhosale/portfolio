import type { APIRoute } from 'astro';
import { getContent } from '../content-source';
import { projectPath } from '../lib/projects';

/** Written by hand, because the site has one home page and one list of projects. */
export const GET: APIRoute = async ({ site }) => {
  const { projects } = await getContent();
  const paths = ['/', ...projects.map(({ slug }) => projectPath(slug))];
  // The schema allows only letters, digits and hyphens in a slug, so nothing needs escaping.
  const urls = paths.map((path) => `  <url><loc>${new URL(path, site).href}</loc></url>`);

  return new Response(
    [
      '<?xml version="1.0" encoding="UTF-8"?>',
      '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
      ...urls,
      '</urlset>',
      '',
    ].join('\n'),
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
