import type { PageServerLoad } from './$types';
import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';

export const load: PageServerLoad = async () => {
	// Latest position per node — ROW_NUMBER guarantees exactly one row per node
	const result = await db.execute(sql`
		SELECT id, long_name, short_name, role, latitude, longitude, rx_time
		FROM (
			SELECT n.id, n.long_name, n.short_name, n.role, p.latitude, p.longitude, r.rx_time,
			       ROW_NUMBER() OVER (PARTITION BY n.id ORDER BY r.rx_time DESC) AS rn
			FROM node n
			INNER JOIN position p ON p.node_id = n.id
			INNER JOIN rx r ON r.position_id = p.id
			WHERE p.latitude IS NOT NULL AND p.longitude IS NOT NULL
			  AND p.latitude != 0 AND p.longitude != 0
		) ranked
		WHERE rn = 1
	`);

	// db.execute returns [rows, fields] from mysql2
	const rows = (result as unknown as [Array<{
		id: number;
		long_name: string | null;
		short_name: string | null;
		role: string | null;
		latitude: string;
		longitude: string;
		rx_time: number | null;
	}>, unknown])[0];

	const nodes = rows
		.map(row => ({
			id: row.id,
			longName: row.long_name,
			shortName: row.short_name,
			role: row.role,
			latitude: parseFloat(row.latitude),
			longitude: parseFloat(row.longitude),
			rxTime: row.rx_time ? Number(row.rx_time) : null,
		}))
		.filter(n => !isNaN(n.latitude) && !isNaN(n.longitude));

	// Signal links: rx.node_id is the sender, rx.receiver_long_id is the receiving/ingesting node
	// Join node on long_id to resolve receiver's DB id for client-side position lookup
	const linksResult = await db.execute(sql`
		SELECT
			r.node_id        AS sender_id,
			n_recv.id        AS receiver_id,
			MAX(r.rssi)      AS best_rssi,
			MAX(r.snr)       AS best_snr,
			COUNT(*)         AS packet_count,
			MAX(r.rx_time)   AS last_seen
		FROM rx r
		INNER JOIN node n_recv ON n_recv.long_id = r.receiver_long_id
		INNER JOIN node n_send ON n_send.id = r.node_id
		WHERE r.receiver_long_id IS NOT NULL
		  AND r.rx_time > UNIX_TIMESTAMP() - 604800
		  AND r.node_id != n_recv.id
		  AND n_send.hop_limit = 0
		GROUP BY r.node_id, n_recv.id
		ORDER BY last_seen DESC
		LIMIT 500
	`);

	const linksRows = (linksResult as unknown as [Array<{
		sender_id: number;
		receiver_id: number;
		best_rssi: number;
		best_snr: number;
		packet_count: number;
		last_seen: number;
	}>, unknown])[0];

	const links = linksRows.map(row => ({
		senderId: row.sender_id,
		receiverId: row.receiver_id,
		bestRssi: Number(row.best_rssi),
		bestSnr: Number(row.best_snr),
		packetCount: Number(row.packet_count),
		lastSeen: Number(row.last_seen),
	}));

	// Route table: neighbor info, traceroutes, routing ACKs — last 24h
	const routeResult = await db.execute(sql`
		SELECT
			n_from.id         AS sender_id,
			n_to.id           AS receiver_id,
			rt.type           AS link_type,
			MAX(rt.snr)       AS best_snr,
			COUNT(*)          AS packet_count,
			MAX(rt.rx_time)   AS last_seen
		FROM route rt
		INNER JOIN node n_from ON n_from.long_id = rt.from_long_id
		INNER JOIN node n_to   ON n_to.long_id   = rt.to_long_id
		WHERE rt.rx_time > UNIX_TIMESTAMP() - 604800
		GROUP BY n_from.id, n_to.id, rt.type
		ORDER BY last_seen DESC
		LIMIT 1000
	`);

	const routeRows = (routeResult as unknown as [Array<{
		sender_id: number;
		receiver_id: number;
		link_type: string;
		best_snr: string | null;
		packet_count: number;
		last_seen: number;
	}>, unknown])[0];

	const routeLinks = routeRows.map(row => ({
		senderId: row.sender_id,
		receiverId: row.receiver_id,
		linkType: row.link_type as 'neighbor' | 'traceroute' | 'routing_ack',
		bestSnr: row.best_snr != null ? parseFloat(row.best_snr) : null,
		packetCount: Number(row.packet_count),
		lastSeen: Number(row.last_seen),
	}));

	return { nodes, links, routeLinks };
};
