import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { messages, rx, nodes } from '$lib/server/schema';
import { eq, sql, isNotNull, and } from 'drizzle-orm';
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

export const load: PageServerLoad = async ({ url }) => {
    const page = parseInt(url.searchParams.get('page') || '1', 10);
    const limitParam = url.searchParams.get('limit') || '20';
    const limit = parseInt(limitParam, 10);
    const allowedLimits = [20, 50, 100];
    if (!allowedLimits.includes(limit)) {
        error(400, 'Invalid limit parameter');
    }
    const skip = (page - 1) * limit;

    const receiverParam = url.searchParams.get('receiver') || '';
    if (receiverParam && !/^\d+$/.test(receiverParam)) {
        error(400, 'Invalid receiver parameter');
    }

    // Distinct receiver nodes that have picked up at least one message over RF
    const receiverRows = await db
        .selectDistinct({ longId: nodes.longId, longName: nodes.longName, shortName: nodes.shortName })
        .from(rx)
        .innerJoin(nodes, eq(nodes.longId, rx.receiverLongId))
        .where(isNotNull(rx.messageId))
        .orderBy(nodes.longName);

    const availableReceivers = receiverRows
        .filter(r => r.longId !== null)
        .map(r => ({
            longId: r.longId!.toString(),
            name: r.longName || r.shortName || `Node ${r.longId}`,
        }));

    // Count query
    let total: number;
    if (receiverParam) {
        const countRows = await db
            .select({ total: sql<number>`COUNT(DISTINCT ${rx.messageId})` })
            .from(rx)
            .where(and(isNotNull(rx.messageId), eq(rx.receiverLongId, BigInt(receiverParam))));
        total = countRows[0]?.total ?? 0;
    } else {
        const countRows = await db.select({ total: sql<number>`COUNT(*)` }).from(messages);
        total = countRows[0]?.total ?? 0;
    }

    // Receiver condition injected into the inner ROW_NUMBER subquery
    const receiverCondition = receiverParam
        ? sql`AND receiver_long_id = ${BigInt(receiverParam)}`
        : sql``;

    type MsgRow = {
        id: number;
        text: string | null;
        node_id: number;
        emoji: string | null;
        rssi: number | null;
        snr: number | null;
        rx_time: number | null;
        via_mqtt: number | null;
        long_name: string | null;
        short_name: string | null;
        hw_model: string | null;
        receiver_long_name: string | null;
        original_text: string | null;
        original_node_long_name: string | null;
        original_node_short_name: string | null;
    };

    // Deduplicated query: one row per message using ROW_NUMBER() to pick the
    // most recent rx reception (or the one matching the selected receiver).
    const result = await db.execute(sql`
        SELECT
            m.id, m.text, m.node_id, m.emoji,
            r.rssi, r.snr, r.rx_time, r.via_mqtt,
            n.long_name, n.short_name, n.hw_model,
            rn.long_name AS receiver_long_name,
            om.text AS original_text,
            on2.long_name AS original_node_long_name, on2.short_name AS original_node_short_name
        FROM messages m
        LEFT JOIN (
            SELECT id, message_id, rssi, snr, rx_time, via_mqtt, receiver_long_id
            FROM (
                SELECT id, message_id, rssi, snr, rx_time, via_mqtt, receiver_long_id,
                       ROW_NUMBER() OVER (PARTITION BY message_id ORDER BY rx_time DESC, id ASC) AS rn
                FROM rx
                WHERE message_id IS NOT NULL ${receiverCondition}
            ) ranked
            WHERE rn = 1
        ) r ON r.message_id = m.id
        LEFT JOIN node n ON n.id = m.node_id
        LEFT JOIN node rn ON rn.long_id = r.receiver_long_id
        LEFT JOIN messages om ON om.packet_id = m.reply_id
        LEFT JOIN node on2 ON on2.id = om.node_id
        ORDER BY r.rx_time DESC
        LIMIT ${limit} OFFSET ${skip}
    `);

    const messageRows = (result as unknown as [MsgRow[], unknown])[0];

    const messageList = messageRows.map(msg => ({
        id: msg.id,
        text: msg.text,
        rx_rssi: msg.rssi,
        rx_snr: msg.snr,
        rx_time: msg.rx_time != null ? Number(msg.rx_time) : null,
        via_mqtt: Boolean(msg.via_mqtt),
        receiver_long_name: msg.receiver_long_name ?? undefined,
        from_node_id: msg.node_id,
        from_node_name: msg.long_name || msg.short_name || `Node ${msg.node_id}`,
        device_image: getDeviceImage(msg.hw_model),
        emoji: msg.emoji ?? null,
        original_text: msg.original_text ?? null,
        original_node_name: msg.original_node_long_name || msg.original_node_short_name || null,
    }));

    return {
        messages: messageList,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        receiver: receiverParam,
        availableReceivers,
    };
};
