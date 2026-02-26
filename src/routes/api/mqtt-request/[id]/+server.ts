import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { DISCORD_ADMIN_ROLE_ID } from '$env/static/private';
import { db } from '$lib/server/db';
import { mqttRequests, users } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const PATCH: RequestHandler = async ({ request, cookies, params }) => {
  const userSession = cookies.get('user_session');

  if (!userSession) {
    return json({ error: 'Not authenticated' }, { status: 401 });
  }

  let sessionUser: { id: number };
  try {
    sessionUser = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  // Verify admin role from DB
  const [dbUser] = await db
    .select({ discordRoles: users.discordRoles })
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);

  if (!dbUser) {
    return json({ error: 'User not found' }, { status: 403 });
  }

  const roles = dbUser.discordRoles ?? [];
  if (!roles.includes(DISCORD_ADMIN_ROLE_ID)) {
    return json({ error: 'Access denied' }, { status: 403 });
  }

  const { approved } = await request.json();

  if (typeof approved !== 'boolean') {
    return json({ error: 'approved must be a boolean' }, { status: 400 });
  }

  const requestId = parseInt(params.id, 10);
  if (isNaN(requestId)) {
    return json({ error: 'Invalid request ID' }, { status: 400 });
  }

  try {
    await db
      .update(mqttRequests)
      .set({
        approved,
        approvedBy: sessionUser.id,
        updatedAt: new Date(),
      })
      .where(eq(mqttRequests.id, requestId));

    return json({ success: true });
  } catch (err) {
    console.error('Error updating MQTT request:', err);
    return json({ error: 'Failed to update request' }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ cookies, params }) => {
  const userSession = cookies.get('user_session');

  if (!userSession) {
    return json({ error: 'Not authenticated' }, { status: 401 });
  }

  let sessionUser: { id: number };
  try {
    sessionUser = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const [dbUser] = await db
    .select({ discordRoles: users.discordRoles })
    .from(users)
    .where(eq(users.id, sessionUser.id))
    .limit(1);

  if (!dbUser) {
    return json({ error: 'User not found' }, { status: 403 });
  }

  const roles = dbUser.discordRoles ?? [];
  if (!roles.includes(DISCORD_ADMIN_ROLE_ID)) {
    return json({ error: 'Access denied' }, { status: 403 });
  }

  const requestId = parseInt(params.id, 10);
  if (isNaN(requestId)) {
    return json({ error: 'Invalid request ID' }, { status: 400 });
  }

  try {
    await db.delete(mqttRequests).where(eq(mqttRequests.id, requestId));
    return json({ success: true });
  } catch (err) {
    console.error('Error deleting MQTT request:', err);
    return json({ error: 'Failed to delete request' }, { status: 500 });
  }
};
