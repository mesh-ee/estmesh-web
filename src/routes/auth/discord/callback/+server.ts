import { redirect } from '@sveltejs/kit';
import {
  DISCORD_CLIENT_ID,
  DISCORD_CLIENT_SECRET,
  DISCORD_REDIRECT_URI,
  DISCORD_INVITE_LINK,
  DISCORD_GUILD_ID
} from '$env/static/private';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { users } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const GET: RequestHandler = async ({ url, cookies }) => {
  const code = url.searchParams.get('code');

  if (!code) {
    throw redirect(302, '/?error=no_code');
  }

  // Exchange code for tokens
  const tokenResponse = await fetch('https://discord.com/api/oauth2/token', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded'
    },
    body: new URLSearchParams({
      client_id: DISCORD_CLIENT_ID,
      client_secret: DISCORD_CLIENT_SECRET,
      grant_type: 'authorization_code',
      code,
      redirect_uri: DISCORD_REDIRECT_URI
    })
  });

  const tokens = await tokenResponse.json();

  if (tokens.error) {
    throw redirect(302, '/?error=token_error');
  }

  // Fetch the Discord user profile
  const userResponse = await fetch('https://discord.com/api/users/@me', {
    headers: {
      Authorization: `Bearer ${tokens.access_token}`
    }
  });

  const discordUser = await userResponse.json();

  // Server-side guild membership check — uses the user's own Bearer token
  // so it only works for the authenticated user (not spoofable by the client).
  const memberResponse = await fetch(
    `https://discord.com/api/users/@me/guilds/${DISCORD_GUILD_ID}/member`,
    {
      headers: {
        Authorization: `Bearer ${tokens.access_token}`
      }
    }
  );

  if (!memberResponse.ok) {
    // 404 = not a member, any other non-2xx = treat as not a member
    const inviteParam = encodeURIComponent(DISCORD_INVITE_LINK);
    throw redirect(302, `/?error=not_in_guild&invite=${inviteParam}`);
  }

  const memberData = await memberResponse.json();
  const discordRoles: string[] = Array.isArray(memberData.roles) ? memberData.roles : [];

  // Check if user already has an account
  const existing = await db
    .select({
      id: users.id,
      username: users.username,
      email: users.email,
      discordId: users.discordId,
      profilePic: users.profilePic
    })
    .from(users)
    .where(eq(users.discordId, discordUser.id))
    .limit(1);

  if (existing.length > 0) {
    const user = existing[0];

    // Update roles on every login
    // JSON.stringify is required — mysql2 won't serialize arrays automatically
    await db
      .update(users)
      .set({ discordRoles: JSON.stringify(discordRoles) as unknown as string[] })
      .where(eq(users.id, user.id));

    cookies.set('user_session', JSON.stringify({
      id: user.id,
      username: user.username,
      email: user.email,
      discord_id: user.discordId,
      profile_pic: user.profilePic
    }), {
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7
    });
    throw redirect(302, '/');
  }

  // New user — store guild roles in the pending cookie so registration can persist them
  const avatarUrl = discordUser.avatar
    ? `https://cdn.discordapp.com/avatars/${discordUser.id}/${discordUser.avatar}.png`
    : null;

  cookies.set('pending_registration', JSON.stringify({
    discord_id: discordUser.id,
    username: discordUser.username,
    email: discordUser.email || '',
    profile_pic: avatarUrl,
    discord_roles: discordRoles
  }), {
    path: '/',
    httpOnly: true,
    secure: false,
    sameSite: 'lax',
    maxAge: 60 * 60
  });

  throw redirect(302, '/register');
};
