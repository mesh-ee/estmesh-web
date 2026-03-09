import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { DISCORD_ADMIN_ROLE_ID } from '$env/static/private';
import { db } from '$lib/server/db';
import { nodes, users } from '$lib/server/schema';
import { eq, like, or } from 'drizzle-orm';

export const GET: RequestHandler = async ({ url, cookies }) => {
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

    const search = url.searchParams.get('search') || '';
    if (!search.trim()) return json({ nodes: [] });

    const searchPattern = `%${search}%`;

    const results = await db
        .select({ id: nodes.id, longName: nodes.longName, shortName: nodes.shortName })
        .from(nodes)
        .where(or(like(nodes.longName, searchPattern), like(nodes.shortName, searchPattern)))
        .orderBy(nodes.longName)
        .limit(10);

    return json({ nodes: results });
};
