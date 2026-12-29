import type { APIRoute } from 'astro';
import { handleContact } from '../../server/contact';

export const prerender = false;

export const POST: APIRoute = ({ request }) => handleContact(request, process.env);
