import type { APIRoute } from 'astro';
import { handleStart } from '../../../server/assistant';

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleStart(request, process.env);
