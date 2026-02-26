import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { nodes, users, rx } from '$lib/server/schema';
import { eq, like, isNotNull, and, or, sql, desc, max } from 'drizzle-orm';
import devices from '$lib/data/devices.json';
import { alias } from 'drizzle-orm/mysql-core';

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

export const load: PageServerLoad = async ({ url }) => {
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limitParam = url.searchParams.get('limit') || '20';
    const limit = parseInt(limitParam, 10);
    const allowedLimits = [20, 50, 100];
    if (!allowedLimits.includes(limit)) {
        error(400, 'Invalid limit parameter');
    }
    const search = url.searchParams.get('search') || '';
    const rolesParam = url.searchParams.get('roles') || '';
    const selectedRoles = rolesParam ? rolesParam.split(',').filter(Boolean) : [];
    const verified = url.searchParams.get('verified') === 'true';
    const receiverParam = url.searchParams.get('receiver') || '';
    if (receiverParam && !/^\d+$/.test(receiverParam)) {
        error(400, 'Invalid receiver parameter');
    }
    const offset = (page - 1) * limit;

    const receiverNode = alias(nodes, 'receiver_node');
    const [roleRows, receiverRows] = await Promise.all([
        db.selectDistinct({ role: nodes.role })
            .from(nodes)
            .where(isNotNull(nodes.role))
            .orderBy(nodes.role),
        db.selectDistinct({ longId: receiverNode.longId, longName: receiverNode.longName, shortName: receiverNode.shortName })
            .from(rx)
            .innerJoin(receiverNode, eq(receiverNode.longId, rx.receiverLongId))
            .where(isNotNull(rx.nodeId))
            .orderBy(receiverNode.longName),
    ]);
    const availableRoles = roleRows.map(r => r.role).filter(Boolean) as string[];
    const availableReceivers = receiverRows
        .filter(r => r.longId !== null)
        .map(r => ({ longId: r.longId!.toString(), name: r.longName || r.shortName || `Node ${r.longId}` }));

    const searchPattern = search ? `%${search}%` : '%';

    const conditions = [];
    if (search) {
        conditions.push(or(like(nodes.longName, searchPattern), like(nodes.shortName, searchPattern)));
    }
    if (selectedRoles.length > 0) {
        conditions.push(sql`${nodes.role} IN (${sql.join(selectedRoles.map(r => sql`${r}`), sql`, `)})`);
    }
    if (verified) {
        conditions.push(isNotNull(nodes.userId));
    }
    if (receiverParam) {
        conditions.push(sql`${nodes.id} IN (SELECT node_id FROM rx WHERE receiver_long_id = ${BigInt(receiverParam)})`);
    }

    const where = conditions.length > 0 ? and(...conditions) : undefined;

    const lastRxSq = db
        .select({
            nodeId: rx.nodeId,
            lastRx: max(rx.rxTime).as('last_rx'),
        })
        .from(rx)
        .groupBy(rx.nodeId)
        .as('lr');

    const [countRows, rows] = await Promise.all([
        db.select({ total: sql<number>`COUNT(*)` }).from(nodes).where(where),
        db.select({
            id: nodes.id,
            longName: nodes.longName,
            shortName: nodes.shortName,
            hwModel: nodes.hwModel,
            role: nodes.role,
            userId: nodes.userId,
            ownerUsername: users.username,
            lastRx: lastRxSq.lastRx,
        })
            .from(nodes)
            .leftJoin(users, eq(users.id, nodes.userId))
            .leftJoin(lastRxSq, eq(lastRxSq.nodeId, nodes.id))
            .where(where)
            .orderBy(desc(lastRxSq.lastRx))
            .limit(limit)
            .offset(offset),
    ]);

    const total = countRows[0]?.total ?? 0;

    // Heard-by: all receivers in last hour + most recent fallback, per node
    const nodeIds = rows.map(r => r.id);
    const PORT_LABELS: Record<number, string> = { 1: 'TEXT', 3: 'POSITION', 4: 'NODEINFO', 67: 'TELEMETRY', 69: 'TRACEROUTE', 70: 'NEIGHBORINFO' };
    const heardByMap = new Map<number, Array<{ id: number; shortName: string | null; rxTime: number; viaMqtt: boolean; packetType: string | null }>>();
    if (nodeIds.length > 0) {
        type HBRow = { node_id: number; receiver_id: number; short_name: string | null; via_mqtt: number; rx_time: number; port: number };
        const result = await db.execute(sql`
            SELECT node_id, receiver_id, short_name, via_mqtt, rx_time, port FROM (
                SELECT r.node_id, n2.id AS receiver_id, n2.short_name, r.via_mqtt, r.rx_time, r.port,
                       ROW_NUMBER() OVER (PARTITION BY r.node_id, r.receiver_long_id ORDER BY r.rx_time DESC) AS rn_per_receiver,
                       ROW_NUMBER() OVER (PARTITION BY r.node_id ORDER BY r.rx_time DESC) AS rn_overall
                FROM rx r
                JOIN node n2 ON n2.long_id = r.receiver_long_id
                WHERE r.node_id IN (${sql.join(nodeIds.map(id => sql`${id}`), sql`, `)})
                  AND r.receiver_long_id IS NOT NULL
            ) t
            WHERE rn_per_receiver = 1
              AND (rx_time > UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) OR rn_overall = 1)
            ORDER BY node_id, rx_time DESC
        `);
        for (const row of (result as unknown as [HBRow[], unknown])[0] ?? []) {
            const entry = { id: row.receiver_id, shortName: row.short_name, rxTime: row.rx_time, viaMqtt: Boolean(row.via_mqtt), packetType: PORT_LABELS[row.port] ?? null };
            const existing = heardByMap.get(row.node_id);
            if (existing) existing.push(entry);
            else heardByMap.set(row.node_id, [entry]);
        }
    }

    const nodeList = rows.map(node => ({
        id: node.id,
        long_name: node.longName,
        short_name: node.shortName,
        hw_model: node.hwModel,
        role: node.role,
        device_image: getDeviceImage(node.hwModel),
        updated_at: node.lastRx ? new Date(Number(node.lastRx) * 1000).toISOString() : null,
        owned: node.userId !== null,
        owner_id: node.userId ?? null,
        owner_name: node.ownerUsername ?? null,
        heard_by: heardByMap.get(node.id) ?? null,
    }));

    return {
        nodes: nodeList,
        page,
        limit,
        search,
        selectedRoles,
        availableRoles,
        verified,
        receiver: receiverParam,
        availableReceivers,
        total,
        totalPages: Math.ceil(total / limit),
    };
};
