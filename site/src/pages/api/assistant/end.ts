import type { APIRoute } from 'astro';
import { handleEnd } from '../../../server/assistant';

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleEnd(request, process.env);
