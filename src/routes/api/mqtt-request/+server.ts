import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { mqttRequests, nodes } from '$lib/server/schema';
import { eq, and, isNull } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, cookies }) => {
  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let sessionUser: { id: number };
  try {
    sessionUser = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const { nodeId, reason, city, nearbyNodes } = await request.json();
  if (!nodeId || !reason?.trim() || !city?.trim() || nearbyNodes == null) {
    return json({ error: 'All fields are required' }, { status: 400 });
  }

  const nodeIdInt = parseInt(nodeId, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  const nearbyCount = parseInt(nearbyNodes, 10);
  if (isNaN(nearbyCount) || nearbyCount < 0) {
    return json({ error: 'Nearby nodes must be a valid number' }, { status: 400 });
  }

  try {
    // Verify the user owns this node
    const ownership = await db
      .select({ id: nodes.id })
      .from(nodes)
      .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, sessionUser.id)))
      .limit(1);

    if (ownership.length === 0) return json({ error: 'You do not own this node' }, { status: 403 });

    // Check for existing pending request for this node
    const existing = await db
      .select({ id: mqttRequests.id })
      .from(mqttRequests)
      .where(and(
        eq(mqttRequests.userId, sessionUser.id),
        eq(mqttRequests.nodeId, nodeIdInt),
        isNull(mqttRequests.approved)
      ))
      .limit(1);

    if (existing.length > 0) {
      return json({ error: 'You already have a pending request for this node' }, { status: 400 });
    }

    await db.insert(mqttRequests).values({
      userId: sessionUser.id,
      nodeId: nodeIdInt,
      reason: reason.trim(),
      city: city.trim(),
      nearbyNodes: nearbyCount,
    });

    return json({ success: true });
  } catch (err) {
    console.error('Error creating MQTT request:', err);
    return json({ error: 'Failed to submit request' }, { status: 500 });
  }
};
