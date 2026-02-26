import type { LayoutServerLoad } from './$types';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const load: LayoutServerLoad = async ({ cookies }) => {
  const userSession = cookies.get('user_session');

  if (userSession) {
    try {
      const user = JSON.parse(userSession);

      const ownedNodes = await db
        .select({ id: nodes.id, longName: nodes.longName })
        .from(nodes)
        .where(eq(nodes.userId, user.id));

      return {
        user,
        ownedNodes: ownedNodes.map(n => ({ id: String(n.id), longName: n.longName })),
      };
    } catch {
      return { user: null, ownedNodes: [] };
    }
  }

  return { user: null, ownedNodes: [] };
};
