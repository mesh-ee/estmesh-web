import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { NODE_VERIFICATION_URL } from '$env/static/private';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq, and, isNull } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, cookies }) => {
  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let sessionUser;
  try {
    sessionUser = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const { nodeId, code } = await request.json();
  if (!nodeId) return json({ error: 'Node ID is required' }, { status: 400 });
  if (!code || code.length !== 6) return json({ error: 'Please enter the 6-digit verification code' }, { status: 400 });

  const nodeIdInt = parseInt(nodeId, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  try {
    const verifyResponse = await fetch(`${NODE_VERIFICATION_URL}/verify/${nodeId}/${code}`, { method: 'GET' });
    const responseText = await verifyResponse.text();
    if (!verifyResponse.ok) {
      let errorMessage = 'Invalid confirmation code';
      try {
        const verifyResult = JSON.parse(responseText);
        errorMessage = verifyResult.error || errorMessage;
      } catch { /* ignore */ }
      return json({ error: errorMessage }, { status: 400 });
    }

    // Check if already owned by this user
    const existing = await db
      .select({ id: nodes.id })
      .from(nodes)
      .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, sessionUser.id)))
      .limit(1);

    if (existing.length > 0) return json({ error: 'You already own this node' }, { status: 400 });

    // Check if already owned by someone else
    const claimed = await db
      .select({ userId: nodes.userId })
      .from(nodes)
      .where(eq(nodes.id, nodeIdInt))
      .limit(1);

    if (claimed.length > 0 && claimed[0].userId !== null) {
      return json({ error: 'This node is already claimed' }, { status: 400 });
    }

    await db.update(nodes).set({ userId: sessionUser.id }).where(eq(nodes.id, nodeIdInt));

    return json({ success: true });
  } catch (err) {
    console.error('Error adding node:', err);
    return json({ error: 'Failed to add node' }, { status: 500 });
  }
};
