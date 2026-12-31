import type { APIRoute } from 'astro';

/**
 * Answers in place of the image endpoint that Astro adds to every site with a server. All pictures
 * are made during the build, and an open endpoint would let anyone use up the server's allowance.
 */
export const prerender = false;

export const GET: APIRoute = () => new Response(null, { status: 404 });
