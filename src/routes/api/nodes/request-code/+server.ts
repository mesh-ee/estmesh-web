import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { NODE_VERIFICATION_URL } from '$env/static/private';

export const POST: RequestHandler = async ({ request, cookies }) => {
  const userSession = cookies.get('user_session');

  if (!userSession) {
    return json({ error: 'Not authenticated' }, { status: 401 });
  }

  const { nodeId } = await request.json();

  if (!nodeId) {
    return json({ error: 'Node ID is required' }, { status: 400 });
  }

  try {
    const response = await fetch(`${NODE_VERIFICATION_URL}/verify/${nodeId}`, {
      method: 'GET'
    });

    if (!response.ok) {
      return json({ error: 'Failed to request verification code from node' }, { status: 500 });
    }

    return json({ success: true, message: 'Verification code sent to node' });
  } catch (error) {
    console.error('Error requesting verification code:', error);
    return json({ error: 'Failed to contact node for verification' }, { status: 500 });
  }
};
