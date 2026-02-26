import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { users, nodes } from '$lib/server/schema';
import { eq } from 'drizzle-orm';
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

export const load: PageServerLoad = async ({ params, cookies }) => {
  const userId = parseInt(params.id, 10);
  if (isNaN(userId)) throw error(404, 'User not found');

  const rows = await db
    .select({ id: users.id, username: users.username, email: users.email, discordId: users.discordId, profilePic: users.profilePic, createdAt: users.createdAt })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (rows.length === 0) throw error(404, 'User not found');
  const user = rows[0];

  const ownedNodes = await db
    .select({ id: nodes.id, longName: nodes.longName, shortName: nodes.shortName, hwModel: nodes.hwModel })
    .from(nodes)
    .where(eq(nodes.userId, user.id));

  const userSession = cookies.get('user_session');
  let isOwnProfile = false;
  if (userSession) {
    try {
      const sessionUser = JSON.parse(userSession);
      isOwnProfile = sessionUser.id === userId;
    } catch { /* ignore */ }
  }

  return {
    profile: {
      id: user.id,
      username: user.username,
      profile_pic: user.profilePic,
      created_at: user.createdAt.toISOString(),
      nodes: ownedNodes.map(n => ({
        id: n.id,
        long_name: n.longName,
        short_name: n.shortName,
        hw_model: n.hwModel,
        device_image: getDeviceImage(n.hwModel),
      })),
    },
    isOwnProfile,
  };
};
