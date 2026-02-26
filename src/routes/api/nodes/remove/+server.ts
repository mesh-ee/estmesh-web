import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, cookies }) => {
  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let sessionUser;
  try {
    sessionUser = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const { nodeId } = await request.json();
  if (!nodeId) return json({ error: 'Node ID is required' }, { status: 400 });

  const nodeIdInt = parseInt(nodeId, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  try {
    await db
      .update(nodes)
      .set({ userId: null })
      .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, sessionUser.id)));

    return json({ success: true });
  } catch (err) {
    console.error('Error removing node:', err);
    return json({ error: 'Failed to remove node' }, { status: 500 });
  }
};
