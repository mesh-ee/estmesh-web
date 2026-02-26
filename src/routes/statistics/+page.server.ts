import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';
import devices from '$lib/data/devices.json';

interface Device {
	hwModel: number;
	hwModelSlug: string;
	displayName: string;
	images?: string[];
}

function getDeviceDisplayName(hwModel: string | null): string {
	if (!hwModel) return 'Unknown';
	const device = (devices as Device[]).find((d) => d.hwModelSlug === hwModel);
	return device?.displayName ?? hwModel;
}

export const load: PageServerLoad = async () => {
	const threeHoursAgo = Math.floor(Date.now() / 1000) - 3 * 60 * 60;

	const [
		topSendersResult,
		topAirUtilResult,
		topChannelUtilResult,
		nodeCountResult,
		hwModelResult,
		roleResult,
		infraNodesResult
	] = await Promise.all([
		// Top 10 packet senders last 3h (exclude known infrastructure/noise nodes)
		db.execute(sql`
      SELECT n.id, n.long_name, n.short_name, n.short_id, COUNT(*) AS packet_count
      FROM rx r
      JOIN node n ON n.id = r.node_id
      WHERE r.rx_time > ${threeHoursAgo}
      GROUP BY r.node_id, n.id, n.long_name, n.short_name, n.short_id
      ORDER BY packet_count DESC
      LIMIT 10
    `),

		// Top 10 nodes by latest air_util (tx util)
		db.execute(sql`
      SELECT n.id, n.long_name, n.short_name, n.short_id, dm.air_util
      FROM (
        SELECT t.node_id, MAX(t.id) AS latest_id
        FROM telemetry t
        JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE dm.air_util IS NOT NULL
        GROUP BY t.node_id
      ) latest
      JOIN telemetry t ON t.id = latest.latest_id
      JOIN device_metrics dm ON dm.telemetry_id = t.id
      JOIN node n ON n.id = t.node_id
      ORDER BY dm.air_util DESC
      LIMIT 10
    `),

		// Top 10 nodes by latest channel_util
		db.execute(sql`
      SELECT n.id, n.long_name, n.short_name, n.short_id, dm.channel_util
      FROM (
        SELECT t.node_id, MAX(t.id) AS latest_id
        FROM telemetry t
        JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE dm.channel_util IS NOT NULL
        GROUP BY t.node_id
      ) latest
      JOIN telemetry t ON t.id = latest.latest_id
      JOIN device_metrics dm ON dm.telemetry_id = t.id
      JOIN node n ON n.id = t.node_id
      ORDER BY dm.channel_util DESC
      LIMIT 10
    `),

		// Total node count
		db.execute(sql`SELECT COUNT(*) AS count FROM node`),

		// Top 10 hardware models
		db.execute(sql`
      SELECT hw_model, COUNT(*) AS count
      FROM node
      WHERE hw_model IS NOT NULL AND hw_model != 'UNSET'
      GROUP BY hw_model
      ORDER BY count DESC
      LIMIT 10
    `),

		// Top 10 roles
		db.execute(sql`
      SELECT role, COUNT(*) AS count
      FROM node
      WHERE role IS NOT NULL
      GROUP BY role
      ORDER BY count DESC
      LIMIT 10
    `),

		// Infrastructure/non-client nodes
		db.execute(sql`
      SELECT n.id, n.short_id, n.long_id, n.long_name, n.short_name, n.role, n.hw_model,
             u.username AS owner_username
      FROM node n
      LEFT JOIN user u ON u.id = n.user_id
      WHERE n.role NOT IN ('CLIENT', 'CLIENT_MUTE', '12', 'CLIENT_HIDDEN')
        AND n.role IS NOT NULL
      ORDER BY n.role, n.long_name
    `)
	]);

	const topSenders = (topSendersResult as unknown as [Array<{
		id: number;
		long_name: string | null;
		short_name: string | null;
		short_id: string | null;
		packet_count: number;
	}>, unknown])[0].map((r) => ({
		id: Number(r.id),
		longName: r.long_name,
		shortName: r.short_name,
		shortId: r.short_id,
		packetCount: Number(r.packet_count)
	}));

	const topAirUtil = (topAirUtilResult as unknown as [Array<{
		id: number;
		long_name: string | null;
		short_name: string | null;
		short_id: string | null;
		air_util: number;
	}>, unknown])[0].map((r) => ({
		id: Number(r.id),
		longName: r.long_name,
		shortName: r.short_name,
		shortId: r.short_id,
		airUtil: Number(r.air_util)
	}));

	const topChannelUtil = (topChannelUtilResult as unknown as [Array<{
		id: number;
		long_name: string | null;
		short_name: string | null;
		short_id: string | null;
		channel_util: number;
	}>, unknown])[0].map((r) => ({
		id: Number(r.id),
		longName: r.long_name,
		shortName: r.short_name,
		shortId: r.short_id,
		channelUtil: Number(r.channel_util)
	}));

	const totalNodes = Number(
		(nodeCountResult as unknown as [Array<{ count: number }>, unknown])[0][0].count
	);

	const topHwModels = (hwModelResult as unknown as [Array<{
		hw_model: string;
		count: number;
	}>, unknown])[0].map((r) => ({
		hwModel: r.hw_model,
		displayName: getDeviceDisplayName(r.hw_model),
		count: Number(r.count)
	}));

	const topRoles = (roleResult as unknown as [Array<{
		role: string;
		count: number;
	}>, unknown])[0].map((r) => ({
		role: r.role,
		count: Number(r.count)
	}));

	const infraNodes = (infraNodesResult as unknown as [Array<{
		id: number;
		short_id: string | null;
		long_id: string | null;
		long_name: string | null;
		short_name: string | null;
		role: string;
		hw_model: string | null;
		owner_username: string | null;
	}>, unknown])[0].map((r) => ({
		id: Number(r.id),
		shortId: r.short_id,
		longId: r.long_id != null ? String(r.long_id) : null,
		longName: r.long_name,
		shortName: r.short_name,
		role: r.role,
		hwModel: r.hw_model,
		hwDisplayName: getDeviceDisplayName(r.hw_model),
		ownerUsername: r.owner_username
	}));

	return {
		topSenders,
		topAirUtil,
		topChannelUtil,
		totalNodes,
		topHwModels,
		topRoles,
		infraNodes
	};
};
