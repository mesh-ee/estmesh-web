import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ cookies }) => {
  const pendingRegistration = cookies.get('pending_registration');

  if (!pendingRegistration) {
    throw redirect(302, '/');
  }

  try {
    const data = JSON.parse(pendingRegistration);
    return {
      discord_id: data.discord_id,
      username: data.username,
      email: data.email,
      profile_pic: data.profile_pic
    };
  } catch {
    throw redirect(302, '/');
  }
};
