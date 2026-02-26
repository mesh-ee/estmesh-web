import { error } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { nodes, users, positions, rx, telemetry, deviceMetrics, environmentMetrics } from '$lib/server/schema';
import { eq, desc, sql, max, and } from 'drizzle-orm';
import devices from '$lib/data/devices.json';
import { marked } from 'marked';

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
  const nodeIdInt = parseInt(params.node_id, 10);
  if (isNaN(nodeIdInt)) throw error(404, 'Node not found');

  const nodeRows = await db
    .select({
      id: nodes.id,
      shortId: nodes.shortId,
      longId: nodes.longId,
      longName: nodes.longName,
      shortName: nodes.shortName,
      role: nodes.role,
      hwModel: nodes.hwModel,
      unmessagable: nodes.unmessagable,
      updatedAt: nodes.updatedAt,
      userId: nodes.userId,
      ownerUsername: users.username,
      ownerProfilePic: users.profilePic,
      pictures: nodes.pictures,
      layoutComponents: nodes.layoutComponents,
      layoutDescription: nodes.layoutDescription,
    })
    .from(nodes)
    .leftJoin(users, eq(users.id, nodes.userId))
    .where(eq(nodes.id, nodeIdInt))
    .limit(1);

  if (nodeRows.length === 0) throw error(404, 'Node not found');
  const node = nodeRows[0];

  let isOwner = false;
  let isLoggedIn = false;
  const userSession = cookies.get('user_session');
  if (userSession) {
    try {
      const sessionUser = JSON.parse(userSession);
      isLoggedIn = true;
      if (node.userId) isOwner = sessionUser.id === node.userId;
    } catch { /* ignore */ }
  }

  const pictures = node.pictures ?? [];
  const rawDescription = node.layoutDescription;
  const layout = {
    components: (node.layoutComponents ?? ['telemetry', 'picture']) as string[],
    description: rawDescription,
    descriptionHtml: rawDescription ? await marked.parse(rawDescription) : null,
  };

  // Latest position joined with rx for timestamp
  const positionRows = await db
    .select({
      latitude: positions.latitude,
      longitude: positions.longitude,
      altitude: positions.altitude,
      sats: positions.sats,
      rxTime: rx.rxTime,
    })
    .from(positions)
    .leftJoin(rx, eq(rx.positionId, positions.id))
    .where(eq(positions.nodeId, nodeIdInt))
    .orderBy(desc(rx.rxTime))
    .limit(1);

  const position = positionRows.length > 0 ? {
    latitude: positionRows[0].latitude ?? null,
    longitude: positionRows[0].longitude ?? null,
    altitude: positionRows[0].altitude ?? null,
    satsInView: positionRows[0].sats ?? null,
    timestamp: positionRows[0].rxTime
      ? new Date(positionRows[0].rxTime * 1000).toISOString()
      : null,
  } : null;

  // Latest telemetry joined with device_metrics and environment_metrics
  const telemetryRows = await db
    .select({
      createdAt: telemetry.createdAt,
      batteryLevel: deviceMetrics.batteryLevel,
      voltage: deviceMetrics.voltage,
      channelUtil: deviceMetrics.channelUtil,
      airUtil: deviceMetrics.airUtil,
      uptime: deviceMetrics.uptime,
      temperature: environmentMetrics.temperature,
      humidity: environmentMetrics.humidity,
      barometricPressure: environmentMetrics.barometricPressure,
    })
    .from(telemetry)
    .leftJoin(deviceMetrics, eq(deviceMetrics.telemetryId, telemetry.id))
    .leftJoin(environmentMetrics, eq(environmentMetrics.telemetryId, telemetry.id))
    .where(eq(telemetry.nodeId, nodeIdInt))
    .orderBy(desc(telemetry.createdAt))
    .limit(1);

  // Heard-by: all receivers in last hour + most recent fallback
  type HBRow = { receiver_id: number; short_name: string | null; via_mqtt: number; rx_time: number; port: number };
  const hbResult = await db.execute(sql`
    SELECT receiver_id, short_name, via_mqtt, rx_time, port FROM (
      SELECT n2.id AS receiver_id, n2.short_name, r.via_mqtt, r.rx_time, r.port,
             ROW_NUMBER() OVER (PARTITION BY r.receiver_long_id ORDER BY r.rx_time DESC) AS rn_per_receiver,
             ROW_NUMBER() OVER (ORDER BY r.rx_time DESC) AS rn_overall
      FROM rx r
      JOIN node n2 ON n2.long_id = r.receiver_long_id
      WHERE r.node_id = ${nodeIdInt}
        AND r.receiver_long_id IS NOT NULL
    ) t
    WHERE rn_per_receiver = 1
      AND (rx_time > UNIX_TIMESTAMP(NOW() - INTERVAL 1 HOUR) OR rn_overall = 1)
    ORDER BY rx_time DESC
  `);

  const PORT_LABELS: Record<number, string> = {
    1: 'TEXT',
    3: 'POSITION',
    4: 'NODEINFO',
    67: 'TELEMETRY',
    69: 'TRACEROUTE',
    70: 'NEIGHBORINFO',
  };

  const heardBy = (hbResult as unknown as [HBRow[], unknown])[0].map(row => ({
    id: row.receiver_id,
    shortName: row.short_name,
    rxTime: row.rx_time,
    viaMqtt: Boolean(row.via_mqtt),
    packetType: PORT_LABELS[row.port] ?? null,
  }));

  // Get latest rx.rxTime and rx.hop_start for this node
  const lastRxRows = await db
    .select({ lastRx: max(rx.rxTime) })
    .from(rx)
    .where(eq(rx.nodeId, nodeIdInt));
  const lastRx = lastRxRows[0]?.lastRx ?? null;
  const lastContacted = lastRx ? new Date(Number(lastRx) * 1000).toISOString() : null;

  // Get hop_start from the latest rx record for this node
  let hopStart: number | null = null;
  if (lastRx) {
    const hopStartRows = await db
      .select({ hopStart: rx.hopStart })
      .from(rx)
      .where(and(eq(rx.nodeId, nodeIdInt), eq(rx.rxTime, lastRx)))
      .limit(1);
    hopStart = hopStartRows[0]?.hopStart ?? null;
  }

  const telemetryData = telemetryRows.length > 0 ? {
    battery: telemetryRows[0].batteryLevel,
    voltage: telemetryRows[0].voltage,
    uptime: telemetryRows[0].uptime?.toString() || null,
    channel_util: telemetryRows[0].channelUtil,
    air_util_tx: telemetryRows[0].airUtil,
    temperature: telemetryRows[0].temperature,
    humidity: telemetryRows[0].humidity,
    pressure: telemetryRows[0].barometricPressure,
  } : null;

  return {
    node: {
      id: node.id,
      short_id: node.shortId,
      long_id: node.longId?.toString() || null,
      long_name: node.longName,
      short_name: node.shortName,
      role: node.role,
      hw_model: node.hwModel,
      is_unmessagable: node.unmessagable,
      device_image: getDeviceImage(node.hwModel),
      last_contacted: lastContacted,
      hop_start: hopStart,
      pictures,
    },
    owner: node.userId
      ? { id: node.userId, username: node.ownerUsername, profile_pic: node.ownerProfilePic }
      : null,
    isOwner,
    isLoggedIn,
    telemetry: telemetryData,
    position,
    layout,
    heardBy,
  };
};
