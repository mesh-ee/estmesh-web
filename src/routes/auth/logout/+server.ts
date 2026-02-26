import { redirect } from '@sveltejs/kit';
import type { RequestHandler } from './$types';

export const GET: RequestHandler = async ({ cookies }) => {
  cookies.delete('user_session', { path: '/' });
  cookies.delete('pending_registration', { path: '/' });
  throw redirect(302, '/');
};
