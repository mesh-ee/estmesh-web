import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { writeFile, mkdir, unlink } from 'fs/promises';
import { existsSync } from 'fs';
import path from 'path';
import { db } from '$lib/server/db';
import { nodes } from '$lib/server/schema';
import { eq, and } from 'drizzle-orm';

const UPLOAD_DIR = process.env.UPLOAD_DIR ?? path.join(process.cwd(), 'uploads');
const MAX_PICTURES = 3;

export const POST: RequestHandler = async ({ request, cookies, params }) => {
  const nodeIdInt = parseInt(params.node_id, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let user;
  try {
    user = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const nodeRows = await db
    .select({ id: nodes.id, pictures: nodes.pictures })
    .from(nodes)
    .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, user.id)))
    .limit(1);

  if (nodeRows.length === 0) return json({ error: 'You do not own this node' }, { status: 403 });

  const existing = nodeRows[0].pictures ?? [];
  if (existing.length >= MAX_PICTURES) {
    return json({ error: `Maximum ${MAX_PICTURES} pictures allowed per node` }, { status: 400 });
  }

  const formData = await request.formData();
  const file = formData.get('picture') as File | null;
  if (!file) return json({ error: 'No file uploaded' }, { status: 400 });

  const allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'image/jpg'];
  const extMimeMap: Record<string, string> = { jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', gif: 'image/gif', webp: 'image/webp' };
  const ext = file.name.split('.').pop()?.toLowerCase() || '';
  const effectiveType = allowedTypes.includes(file.type) ? file.type : (extMimeMap[ext] ?? file.type);
  if (!allowedTypes.includes(effectiveType)) {
    return json({ error: 'Invalid file type. Only JPEG, PNG, GIF, and WebP are allowed.' }, { status: 400 });
  }

  if (file.size > 5 * 1024 * 1024) {
    return json({ error: 'File too large. Maximum size is 5MB.' }, { status: 400 });
  }

  const nodesDir = path.join(UPLOAD_DIR, 'nodes');
  if (!existsSync(nodesDir)) await mkdir(nodesDir, { recursive: true });
  const filename = `${nodeIdInt}_${Date.now()}.${ext || 'jpg'}`;
  const filepath = path.join(nodesDir, filename);
  await writeFile(filepath, Buffer.from(await file.arrayBuffer()));

  const pictureUrl = `/uploads/nodes/${filename}`;
  // Use timestamp as the picture ID so the frontend can reference it for deletion
  const pictureId = Date.now();

  const updated = [...existing, { id: pictureId, url: pictureUrl }];
  await db.update(nodes).set({ pictures: updated }).where(eq(nodes.id, nodeIdInt));

  return json({ success: true, pictureId, pictureUrl });
};

export const DELETE: RequestHandler = async ({ request, cookies, params }) => {
  const nodeIdInt = parseInt(params.node_id, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  const userSession = cookies.get('user_session');
  if (!userSession) return json({ error: 'Not authenticated' }, { status: 401 });

  let user;
  try {
    user = JSON.parse(userSession);
  } catch {
    return json({ error: 'Invalid session' }, { status: 401 });
  }

  const nodeRows = await db
    .select({ id: nodes.id, pictures: nodes.pictures })
    .from(nodes)
    .where(and(eq(nodes.id, nodeIdInt), eq(nodes.userId, user.id)))
    .limit(1);

  if (nodeRows.length === 0) return json({ error: 'You do not own this node' }, { status: 403 });

  const { pictureId } = await request.json();
  if (!pictureId) return json({ error: 'Picture ID is required' }, { status: 400 });

  const existing = nodeRows[0].pictures ?? [];
  const picture = existing.find(p => p.id === pictureId);
  if (!picture) return json({ error: 'Picture not found' }, { status: 404 });

  // Delete file from disk
  const filename = picture.url.replace('/uploads/nodes/', '');
  const filepath = path.join(UPLOAD_DIR, 'nodes', filename);
  if (existsSync(filepath)) await unlink(filepath).catch(() => {});

  const updated = existing.filter(p => p.id !== pictureId);
  await db.update(nodes).set({ pictures: updated }).where(eq(nodes.id, nodeIdInt));

  return json({ success: true });
};
