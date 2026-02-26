import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { users } from '$lib/server/schema';
import { eq } from 'drizzle-orm';

export const POST: RequestHandler = async ({ request, cookies }) => {
  const pendingRegistration = cookies.get('pending_registration');

  if (!pendingRegistration) {
    return json({ error: 'No pending registration found' }, { status: 400 });
  }

  let pendingData;
  try {
    pendingData = JSON.parse(pendingRegistration);
  } catch {
    return json({ error: 'Invalid registration data' }, { status: 400 });
  }

  const { username, email } = await request.json();

  // Validate input
  if (!username || username.length < 3 || username.length > 32) {
    return json({ error: 'Username must be between 3 and 32 characters' }, { status: 400 });
  }

  if (!email || !email.includes('@')) {
    return json({ error: 'Please enter a valid email address' }, { status: 400 });
  }

  try {
    const existingUsers = await db
      .select({ id: users.id })
      .from(users)
      .where(eq(users.username, username))
      .limit(1);

    if (existingUsers.length > 0) {
      return json({ error: 'Username is already taken' }, { status: 400 });
    }

    const result = await db.insert(users).values({
      username,
      email,
      discordId: pendingData.discord_id,
      profilePic: pendingData.profile_pic,
      discordRoles: JSON.stringify(Array.isArray(pendingData.discord_roles) ? pendingData.discord_roles : []) as unknown as string[]
    });

    // Clear pending registration cookie
    cookies.delete('pending_registration', { path: '/' });

    // Set user session
    cookies.set('user_session', JSON.stringify({
      id: result[0].insertId,
      username,
      email,
      discord_id: pendingData.discord_id,
      profile_pic: pendingData.profile_pic
    }), {
      path: '/',
      httpOnly: true,
      secure: false,
      sameSite: 'lax',
      maxAge: 60 * 60 * 24 * 7 // 1 week
    });

    return json({ success: true });
  } catch (error) {
    console.error('Registration error:', error);
    return json({ error: 'Failed to create account' }, { status: 500 });
  }
};
