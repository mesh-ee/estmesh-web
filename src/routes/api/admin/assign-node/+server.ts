import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { DISCORD_ADMIN_ROLE_ID } from '$env/static/private';
import { db } from '$lib/server/db';
import { nodes, users } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, cookies }) => {
    const userSession = cookies.get('user_session');
    if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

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

    if (!dbUser || !(dbUser.discordRoles ?? []).includes(DISCORD_ADMIN_ROLE_ID)) {
        return json({ error: 'Access denied' }, { status: 403 });
    }

    const body = await request.json();
    const { nodeId, userId } = body;

    if (!nodeId || typeof nodeId !== 'number') return json({ error: 'Node ID is required' }, { status: 400 });
    if (!userId || typeof userId !== 'number') return json({ error: 'User ID is required' }, { status: 400 });

    const [node] = await db
        .select({ id: nodes.id, longName: nodes.longName })
        .from(nodes)
        .where(eq(nodes.id, nodeId))
        .limit(1);
    if (!node) return json({ error: 'Node not found' }, { status: 404 });

    const [user] = await db
        .select({ id: users.id })
        .from(users)
        .where(eq(users.id, userId))
        .limit(1);
    if (!user) return json({ error: 'User not found' }, { status: 404 });

    await db.update(nodes).set({ userId }).where(eq(nodes.id, nodeId));

    return json({ success: true });
};
