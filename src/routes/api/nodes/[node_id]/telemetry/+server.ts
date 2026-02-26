import { json } from '@sveltejs/kit';
import type { RequestHandler } from './$types';
import { db } from '$lib/server/db';
import { telemetry, deviceMetrics, environmentMetrics } from '$lib/server/schema';
import { eq, and, isNotNull, desc } from 'drizzle-orm';

// Map frontend metric keys to the correct joined table and column
const METRIC_MAP = {
  battery:      { join: 'device',      col: deviceMetrics.batteryLevel },
  voltage:      { join: 'device',      col: deviceMetrics.voltage },
  channel_util: { join: 'device',      col: deviceMetrics.channelUtil },
  air_util_tx:  { join: 'device',      col: deviceMetrics.airUtil },
  temperature:  { join: 'environment', col: environmentMetrics.temperature },
  humidity:     { join: 'environment', col: environmentMetrics.humidity },
  pressure:     { join: 'environment', col: environmentMetrics.barometricPressure },
} as const;

type Metric = keyof typeof METRIC_MAP;

export const GET: RequestHandler = async ({ params, url }) => {
  const nodeIdInt = parseInt(params.node_id, 10);
  if (isNaN(nodeIdInt)) return json({ error: 'Invalid node ID' }, { status: 400 });

  const metric = url.searchParams.get('metric') as Metric | null;
  if (!metric || !(metric in METRIC_MAP)) {
    return json({ error: 'Invalid metric' }, { status: 400 });
  }

  const { join, col } = METRIC_MAP[metric];

  if (join === 'device') {
    const rows = await db
      .select({ createdAt: telemetry.createdAt, value: col })
      .from(telemetry)
      .innerJoin(deviceMetrics, eq(deviceMetrics.telemetryId, telemetry.id))
      .where(and(eq(telemetry.nodeId, nodeIdInt), isNotNull(col)))
      .orderBy(desc(telemetry.createdAt))
      .limit(100);

    return json(
      rows.reverse().map(r => ({ time: r.createdAt, value: Number(r.value) }))
    );
  } else {
    const rows = await db
      .select({ createdAt: telemetry.createdAt, value: col })
      .from(telemetry)
      .innerJoin(environmentMetrics, eq(environmentMetrics.telemetryId, telemetry.id))
      .where(and(eq(telemetry.nodeId, nodeIdInt), isNotNull(col)))
      .orderBy(desc(telemetry.createdAt))
      .limit(100);

    return json(
      rows.reverse().map(r => ({ time: r.createdAt, value: Number(r.value) }))
    );
  }
};
