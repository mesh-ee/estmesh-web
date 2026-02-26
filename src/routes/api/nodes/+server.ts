import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq, like, and, or, isNull, ne, sql } from 'drizzle-orm';

export const GET: RequestHandler = async ({ url, cookies }) => {
  const search = url.searchParams.get('search') || '';
  const page = parseInt(url.searchParams.get('page') || '1');
  const limit = 10;
  const offset = (page - 1) * limit;

  // Exclude the current user's already-owned nodes from search results
  let sessionUserId: number | null = null;
  const userSession = cookies.get('user_session');
  if (userSession) {
    try {
      const sessionUser = JSON.parse(userSession);
      sessionUserId = sessionUser.id;
    } catch { /* ignore */ }
  }

  const searchPattern = `%${search}%`;

  const conditions = [
    or(like(nodes.longName, searchPattern), like(nodes.shortName, searchPattern)),
  ];

  if (sessionUserId !== null) {
    // Exclude nodes already owned by this user
    conditions.push(or(isNull(nodes.userId), ne(nodes.userId, sessionUserId)));
  }

  const where = and(...conditions);

  try {
    const [countRows, rows] = await Promise.all([
      db.select({ total: sql<number>`COUNT(*)` }).from(nodes).where(where),
      db.select({ id: nodes.id, longName: nodes.longName, shortName: nodes.shortName })
        .from(nodes)
        .where(where)
        .orderBy(nodes.longName)
        .limit(limit)
        .offset(offset),
    ]);

    const total = countRows[0]?.total ?? 0;

    return json({
      nodes: rows.map(n => ({ id: n.id, long_name: n.longName, short_name: n.shortName })),
      total,
      page,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    console.error('Error fetching nodes:', err);
    return json({ error: 'Failed to fetch nodes' }, { status: 500 });
  }
};
