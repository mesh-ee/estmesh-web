import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { sql } from 'drizzle-orm';

const ALLOWED_METRICS = {
  channel_util: true,
  air_util_tx: true,
  packets: true,
} as const;


export const GET: RequestHandler = async ({ url }) => {
  const metric = url.searchParams.get('metric');
  if (!metric || !(metric in ALLOWED_METRICS)) {
    return json({ error: 'Invalid metric' }, { status: 400 });
  }

  try {
    let result;

    if (metric === 'packets') {
      // Count rx rows per hour (covers messages + positions) + telemetry per hour + node updates per hour
      result = await db.execute(sql`
        SELECT hour_bucket AS time, SUM(cnt) AS value FROM (
          SELECT DATE_FORMAT(FROM_UNIXTIME(rx_time), '%Y-%m-%dT%H:00:00Z') AS hour_bucket, COUNT(*) AS cnt
          FROM rx WHERE rx_time > UNIX_TIMESTAMP(NOW() - INTERVAL 24 HOUR)
          GROUP BY hour_bucket
          UNION ALL
          SELECT DATE_FORMAT(created_at, '%Y-%m-%dT%H:00:00Z') AS hour_bucket, COUNT(*) AS cnt
          FROM telemetry WHERE created_at > NOW() - INTERVAL 24 HOUR
          GROUP BY hour_bucket
          UNION ALL
          SELECT DATE_FORMAT(updated_at, '%Y-%m-%dT%H:00:00Z') AS hour_bucket, COUNT(*) AS cnt
          FROM node WHERE updated_at > NOW() - INTERVAL 24 HOUR
          GROUP BY hour_bucket
        ) combined
        GROUP BY hour_bucket ORDER BY hour_bucket
      `);
    } else if (metric === 'channel_util') {
      result = await db.execute(sql`
        SELECT DATE_FORMAT(t.created_at, '%Y-%m-%dT%H:00:00Z') AS time,
               ROUND(AVG(dm.channel_util), 2) AS value
        FROM telemetry t
        JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE t.created_at > NOW() - INTERVAL 24 HOUR
          AND dm.channel_util IS NOT NULL
        GROUP BY time ORDER BY time
      `);
    } else {
      // air_util_tx maps to device_metrics.air_util
      result = await db.execute(sql`
        SELECT DATE_FORMAT(t.created_at, '%Y-%m-%dT%H:00:00Z') AS time,
               ROUND(AVG(dm.air_util), 2) AS value
        FROM telemetry t
        JOIN device_metrics dm ON dm.telemetry_id = t.id
        WHERE t.created_at > NOW() - INTERVAL 24 HOUR
          AND dm.air_util IS NOT NULL
        GROUP BY time ORDER BY time
      `);
    }

    const rows = (result as unknown as [Array<{ time: string; value: number }>, unknown])[0];
    return json(rows.map(r => ({ time: r.time, value: Number(r.value) })));
  } catch (err) {
    console.error('Telemetry API error:', err);
    return json({ error: 'Failed to fetch telemetry' }, { status: 500 });
  }
};
