import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { DISCORD_ADMIN_ROLE_ID } from '$env/static/private';
import { db } from '$lib/server/db';
import { users, mqttRequests } from '$lib/server/schema';
import { eq, desc } from 'drizzle-orm';

export const load: PageServerLoad = async ({ cookies }) => {
    const userSession = cookies.get('user_session');

    if (!userSession) {
        throw error(403, 'Not authenticated');
    }

    let sessionUser: { id: number };
    try {
        sessionUser = JSON.parse(userSession);
    } catch {
        throw error(403, 'Invalid session');
    }

    // Look up the user's Discord roles from the database — never trust the cookie alone
    const [dbUser] = await db
        .select({ discordRoles: users.discordRoles })
        .from(users)
        .where(eq(users.id, sessionUser.id))
        .limit(1);

    if (!dbUser) {
        throw error(403, 'User not found');
    }

    const roles = dbUser.discordRoles ?? [];
    if (!roles.includes(DISCORD_ADMIN_ROLE_ID)) {
        throw error(403, 'Access denied');
    }

    // Authorized — load all registered users
    const allUsers = await db
        .select({
            id: users.id,
            username: users.username,
            email: users.email,
            profilePic: users.profilePic,
            discordRoles: users.discordRoles,
            createdAt: users.createdAt
        })
        .from(users)
        .orderBy(desc(users.createdAt));

    // Load MQTT requests with requester info
    const allRequests = await db
        .select({
            id: mqttRequests.id,
            nodeId: mqttRequests.nodeId,
            reason: mqttRequests.reason,
            city: mqttRequests.city,
            nearbyNodes: mqttRequests.nearbyNodes,
            approved: mqttRequests.approved,
            approvedBy: mqttRequests.approvedBy,
            createdAt: mqttRequests.createdAt,
            userId: mqttRequests.userId,
            username: users.username,
            profilePic: users.profilePic,
        })
        .from(mqttRequests)
        .innerJoin(users, eq(mqttRequests.userId, users.id))
        .orderBy(desc(mqttRequests.createdAt));

    // Get approver usernames
    const approverIds = [...new Set(allRequests.filter(r => r.approvedBy).map(r => r.approvedBy!))];
    let approverMap: Record<number, string> = {};
    if (approverIds.length > 0) {
        for (const approverId of approverIds) {
            const [approver] = await db
                .select({ username: users.username })
                .from(users)
                .where(eq(users.id, approverId))
                .limit(1);
            if (approver) approverMap[approverId] = approver.username;
        }
    }

    return {
        users: allUsers.map(u => ({
            id: u.id,
            username: u.username,
            email: u.email,
            profilePic: u.profilePic,
            isAdmin: (u.discordRoles ?? []).includes(DISCORD_ADMIN_ROLE_ID),
            createdAt: u.createdAt.toISOString()
        })),
        mqttRequests: allRequests.map(r => ({
            id: r.id,
            nodeId: r.nodeId,
            reason: r.reason,
            city: r.city,
            nearbyNodes: r.nearbyNodes,
            approved: r.approved,
            approvedByUsername: r.approvedBy ? approverMap[r.approvedBy] ?? null : null,
            createdAt: r.createdAt.toISOString(),
            userId: r.userId,
            username: r.username,
            profilePic: r.profilePic,
        }))
    };
};
