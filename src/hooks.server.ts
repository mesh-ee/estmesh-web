import { redirect } from '@sveltejs/kit';
import type { Handle, HandleServerError } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	if (event.url.pathname.startsWith('/en/')) {
		redirect(301, '/');
	}
	return resolve(event);
};

export const handleError: HandleServerError = ({ error }) => {
  const e = error as { message?: string; cause?: { message?: string; code?: string; sqlMessage?: string; sql?: string } };
  if (e?.cause) {
    console.error('[DB ERROR]', {
      code: e.cause.code,
      message: e.cause.message ?? e.cause.sqlMessage,
      sql: e.cause.sql,
    });
  }
};
