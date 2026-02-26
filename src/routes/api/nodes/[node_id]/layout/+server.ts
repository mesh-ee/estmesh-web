import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';

const VALID_COMPONENTS = ['telemetry', 'picture', 'description', 'map'];

export const POST: RequestHandler = async ({ request, cookies, params }) => {
  const nodeIdInt = parseInt(params.node_id, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let user;
  try {
    user = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const ownerRows = await db
    .select({ id: nodes.id })
    .from(nodes)
    .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, user.id)))
    .limit(1);

  if (ownerRows.length === 0) return json({ error: 'You do not own this node' }, { status: 403 });

  let body;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'Invalid request body' }, { status: 400 });
  }

  const { slots, description } = body as { slots: unknown; description: unknown };

  if (
    !Array.isArray(slots) ||
    slots.length > 5 ||
    slots.some(c => c !== null && !VALID_COMPONENTS.includes(c))
  ) {
    return json({ error: 'Invalid slots' }, { status: 400 });
  }

  const placed = slots.filter(Boolean) as string[];
  if (new Set(placed).size !== placed.length) {
    return json({ error: 'Duplicate components' }, { status: 400 });
  }

  const cleanDescription = typeof description === 'string' ? description.trim().slice(0, 1000) || null : null;

  await db
    .update(nodes)
    .set({ layoutComponents: slots, layoutDescription: cleanDescription, updatedAt: new Date() })
    .where(eq(nodes.id, nodeIdInt));

  return json({ success: true });
};
