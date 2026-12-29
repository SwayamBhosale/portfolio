import type { APIRoute } from 'astro';
import { handleMessage } from '../../../server/assistant';

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleMessage(request, process.env);
