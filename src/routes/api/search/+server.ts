import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { nodes, users } from '$lib/server/schema';
import { like, or, sql } from 'drizzle-orm';
import devices from '$lib/data/devices.json';

interface Device {
  hwModel: number;
  hwModelSlug: string;
  displayName: string;
  images?: string[];
}

function getDeviceImage(hwModel: string | null): string | null {
  if (!hwModel) return 'diy.svg';
  const device = (devices as Device[]).find(d => d.hwModelSlug === hwModel);
  return device?.images?.[0] || 'diy.svg';
}

export const GET: RequestHandler = async ({ url }) => {
  const query = url.searchParams.get('q')?.trim() || '';
  if (query.length < 2) return json({ nodes: [], users: [] });

  const searchPattern = `%${query}%`;
  const prefixPattern = `${query}%`;

  const [nodeRows, userRows] = await Promise.all([
    db
      .select({ id: nodes.id, longName: nodes.longName, shortName: nodes.shortName, shortId: nodes.shortId, hwModel: nodes.hwModel })
      .from(nodes)
      .where(or(like(nodes.longName, searchPattern), like(nodes.shortName, searchPattern), like(nodes.shortId, searchPattern)))
      .orderBy(sql`CASE WHEN ${nodes.longName} LIKE ${prefixPattern} THEN 1 WHEN ${nodes.shortName} LIKE ${prefixPattern} THEN 2 ELSE 3 END`)
      .limit(8),

    db
      .select({ id: users.id, username: users.username, profilePic: users.profilePic })
      .from(users)
      .where(like(users.username, searchPattern))
      .orderBy(sql`CASE WHEN ${users.username} LIKE ${prefixPattern} THEN 1 ELSE 2 END`)
      .limit(5),
  ]);

  return json({
    nodes: nodeRows.map(n => ({
      id: n.id,
      long_name: n.longName,
      short_name: n.shortName,
      short_id: n.shortId,
      device_image: getDeviceImage(n.hwModel),
    })),
    users: userRows.map(u => ({
      id: u.id,
      username: u.username,
      profile_pic: u.profilePic,
    })),
  });
};
