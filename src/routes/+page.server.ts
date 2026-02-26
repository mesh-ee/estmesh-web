import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { nodes, users, messages, rx } from '$lib/server/schema';
import { eq, desc, sql, max } from 'drizzle-orm';
import { alias } from 'drizzle-orm/mysql-core';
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
  const error = url.searchParams.get('error');
  const invite = url.searchParams.get('invite');

  // Derived table: latest rx_time per node
  const lastRxSq = db
    .select({
      nodeId: rx.nodeId,
      lastRx: max(rx.rxTime).as('last_rx'),
    })
    .from(rx)
    .groupBy(rx.nodeId)
    .as('lr');

  const [nodeRows, messageRows, statsRows] = await Promise.all([
    db.select({
      id: nodes.id,
      shortId: nodes.shortId,
      longId: nodes.longId,
      longName: nodes.longName,
      shortName: nodes.shortName,
      role: nodes.role,
      hwModel: nodes.hwModel,
      userId: nodes.userId,
      ownerUsername: users.username,
      lastRx: lastRxSq.lastRx,
    })
      .from(nodes)
      .leftJoin(users, eq(users.id, nodes.userId))
      .leftJoin(lastRxSq, eq(lastRxSq.nodeId, nodes.id))
      .orderBy(desc(lastRxSq.lastRx))
      .limit(20),

    (() => {
      const origMsg = alias(messages, 'orig_msg');
      const origNode = alias(nodes, 'orig_node');
      return db.select({
        id: messages.id,
        text: messages.text,
        fromNodeId: messages.nodeId,
        rssi: rx.rssi,
        snr: rx.snr,
        rxTime: rx.rxTime,
        viaMqtt: rx.viaMqtt,
        longName: nodes.longName,
        shortName: nodes.shortName,
        hwModel: nodes.hwModel,
        emoji: messages.emoji,
        originalText: origMsg.text,
        originalNodeLongName: origNode.longName,
        originalNodeShortName: origNode.shortName,
      })
        .from(messages)
        .leftJoin(rx, eq(rx.messageId, messages.id))
        .leftJoin(nodes, eq(nodes.id, messages.nodeId))
        .leftJoin(origMsg, eq(origMsg.packetId, messages.replyId))
        .leftJoin(origNode, eq(origNode.id, origMsg.nodeId))
        .orderBy(desc(rx.rxTime))
        .limit(20);
    })(),

    db.select({
      packetsPerHour: sql<number>`(
        SELECT COUNT(*) FROM rx WHERE rx_time > UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR)
      ) + (
        SELECT COUNT(*) FROM node WHERE updated_at > NOW() - INTERVAL 1 HOUR
      )`,
      nodeCount: sql<number>`(SELECT COUNT(*) FROM node WHERE updated_at > NOW() - INTERVAL 1 DAY)`,
      avgChannelUtil: sql<string | null>`(
        SELECT ROUND(AVG(dm.channel_util), 1)
        FROM telemetry t JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE t.created_at > NOW() - INTERVAL 1 HOUR AND dm.channel_util IS NOT NULL
      )`,
      avgAirUtilTx: sql<string | null>`(
        SELECT ROUND(AVG(dm.air_util), 1)
        FROM telemetry t JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE t.created_at > NOW() - INTERVAL 1 HOUR AND dm.air_util IS NOT NULL
      )`,
    }).from(sql`dual`),
  ]);

  const statsRow = statsRows[0];
  const stats = {
    packetsPerHour: statsRow.packetsPerHour ?? 0,
    nodeCount: statsRow.nodeCount ?? 0,
    avgChannelUtil: statsRow.avgChannelUtil !== null ? parseFloat(statsRow.avgChannelUtil) : null,
    avgAirUtilTx: statsRow.avgAirUtilTx !== null ? parseFloat(statsRow.avgAirUtilTx) : null,
  };

  // Heard-by: all receivers in last hour + most recent fallback, per node
  const nodeIds = nodeRows.map(n => n.id);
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
    for (const row of (result as unknown as [HBRow[], unknown])[0]) {
      const entry = { id: row.receiver_id, shortName: row.short_name, rxTime: row.rx_time, viaMqtt: Boolean(row.via_mqtt), packetType: PORT_LABELS[row.port] ?? null };
      const existing = heardByMap.get(row.node_id);
      if (existing) existing.push(entry);
      else heardByMap.set(row.node_id, [entry]);
    }
  }

  const nodeList = nodeRows.map(node => ({
    id: node.id,
    short_id: node.shortId,
    long_id: node.longId?.toString() || null,
    long_name: node.longName,
    short_name: node.shortName,
    role: node.role,
    hw_model: node.hwModel,
    device_image: getDeviceImage(node.hwModel),
    last_contacted: node.lastRx ? new Date(Number(node.lastRx) * 1000).toISOString() : null,
    owned: node.userId !== null,
    owner_id: node.userId ?? null,
    owner_name: node.ownerUsername ?? null,
    heard_by: heardByMap.get(node.id) ?? null,
  }));

  const messageList = messageRows.map(msg => ({
    id: msg.id,
    text: msg.text,
    rx_rssi: msg.rssi,
    rx_snr: msg.snr,
    rx_time: msg.rxTime ?? null,
    via_mqtt: msg.viaMqtt ?? false,
    from_node_id: msg.fromNodeId,
    from_node_name: msg.longName || msg.shortName || `Node ${msg.fromNodeId}`,
    device_image: getDeviceImage(msg.hwModel),
    emoji: msg.emoji ?? null,
    original_text: msg.originalText ?? null,
    original_node_name: msg.originalNodeLongName || msg.originalNodeShortName || null,
  }));

  return {
    nodes: nodeList,
    messages: [...new Map(messageList.map(msg => [msg.id, msg])).values()],
    stats,
    error,
    invite,
  };
};
